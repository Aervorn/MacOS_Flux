//! Accès réseau : téléchargement de la page d'un article.
//! (Le téléchargement des flux et des images viendra aux étapes suivantes.)

use std::borrow::Cow;
use std::time::Duration;

use reqwest::header::{ACCEPT, ACCEPT_LANGUAGE, ETAG, IF_MODIFIED_SINCE, IF_NONE_MATCH, LAST_MODIFIED};
use reqwest::StatusCode;
use serde::Serialize;

use crate::error::{Error, FeedError, Result};

/// User-Agent de Safari : certains sites (Cloudflare…) bloquent les clients inconnus.
const USER_AGENT: &str =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";

/// Taille maximale d'une page téléchargée.
const MAX_PAGE_BYTES: usize = 10 << 20;
/// Taille maximale d'un flux téléchargé.
const MAX_FEED_BYTES: usize = 30 << 20;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FetchedPage {
    pub html: String,
    /// Adresse finale, après redirections (sert de base aux liens relatifs).
    pub final_url: String,
}

/// Seules les adresses http(s) sont téléchargées.
pub fn is_http_url(url: &str) -> bool {
    let lower = url.trim().to_ascii_lowercase();
    lower.starts_with("http://") || lower.starts_with("https://")
}

/// UTF-8, sinon Windows-1252 : les accents de Latin-1, plus « ’ », « € », « œ »… que les vieux sites
/// envoient en se disant souvent « ISO-8859-1 » (les navigateurs font la même lecture).
pub fn decode_text(bytes: &[u8]) -> Cow<'_, str> {
    match std::str::from_utf8(bytes) {
        Ok(s) => Cow::Borrowed(s),
        Err(_) => encoding_rs::WINDOWS_1252.decode_without_bom_handling(bytes).0,
    }
}

const PAGE_ACCEPT: &str = "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8";
const FEED_ACCEPT: &str = "application/rss+xml, application/atom+xml, application/feed+json, application/xml, text/xml, application/json;q=0.9, text/html;q=0.9, */*;q=0.8";
const IMAGE_ACCEPT: &str = "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.5";

/// Client partagé (connexions réutilisées).
fn client() -> &'static reqwest::Client {
    static CLIENT: std::sync::OnceLock<reqwest::Client> = std::sync::OnceLock::new();
    CLIENT.get_or_init(|| {
        reqwest::Client::builder()
            .user_agent(USER_AGENT)
            .timeout(Duration::from_secs(20))
            .build()
            .expect("client HTTP")
    })
}

/// Y a-t-il une connexion à Internet ? Essaie la page de test d'Apple (4 s au plus) :
/// n'importe quelle réponse HTTP prouve que le réseau passe.
pub async fn is_online() -> bool {
    let Ok(client) = reqwest::Client::builder().timeout(Duration::from_secs(4)).build() else { return true };
    client.get("https://captive.apple.com/hotspot-detect.html").send().await.is_ok()
}

/// Ce qui identifie la version d'un fichier chez son serveur (`ETag` et `Last-Modified`), à lui renvoyer tel quel.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct Validators {
    pub etag: Option<String>,
    pub last_modified: Option<String>,
}

/// Réponse brute : contenu et adresse finale (après redirections).
pub struct Response {
    pub data: Vec<u8>,
    pub final_url: String,
    pub validators: Validators,
}

/// Télécharge une adresse http(s). Une réponse hors 2xx est une erreur.
pub async fn get(url: &str, accept: &str, max_bytes: usize) -> Result<Response> {
    match get_if_changed(url, accept, max_bytes, &Validators::default()).await? {
        Some(response) => Ok(response),
        // 304 sans l'avoir demandé : le serveur se trompe
        None => Err(Error::Feed(FeedError::Http(StatusCode::NOT_MODIFIED.as_u16()))),
    }
}

/// Comme `get`, mais `None` si le serveur répond que rien n'a changé depuis `known`.
async fn get_if_changed(url: &str, accept: &str, max_bytes: usize, known: &Validators) -> Result<Option<Response>> {
    if !is_http_url(url) {
        return Err(Error::Feed(FeedError::InvalidUrl));
    }
    let mut request = client().get(url.trim()).header(ACCEPT, accept).header(ACCEPT_LANGUAGE, "fr-FR,fr;q=0.9,en;q=0.8");
    if let Some(etag) = &known.etag {
        request = request.header(IF_NONE_MATCH, etag);
    }
    if let Some(date) = &known.last_modified {
        request = request.header(IF_MODIFIED_SINCE, date);
    }
    let response = request.send().await?;
    let status = response.status();
    if status == StatusCode::NOT_MODIFIED {
        return Ok(None);
    }
    if !status.is_success() {
        return Err(Error::Feed(FeedError::Http(status.as_u16())));
    }
    let final_url = response.url().to_string();
    let header = |name| response.headers().get(name).and_then(|v| v.to_str().ok()).map(str::to_string);
    let validators = Validators { etag: header(ETAG), last_modified: header(LAST_MODIFIED) };
    if response.content_length().is_some_and(|n| n as usize > max_bytes) {
        return Err(Error::Code("too_large"));
    }
    let bytes = response.bytes().await?;
    if bytes.len() > max_bytes {
        return Err(Error::Code("too_large"));
    }
    Ok(Some(Response { data: bytes.to_vec(), final_url, validators }))
}

pub async fn get_feed(url: &str) -> Result<Response> {
    get(url, FEED_ACCEPT, MAX_FEED_BYTES).await
}

/// Flux déjà connu : `None` s'il n'a pas changé depuis la dernière lecture.
pub async fn get_feed_if_changed(url: &str, known: &Validators) -> Result<Option<Response>> {
    get_if_changed(url, FEED_ACCEPT, MAX_FEED_BYTES, known).await
}

pub async fn get_image(url: &str) -> Result<Response> {
    get(url, IMAGE_ACCEPT, 8 << 20).await
}

pub async fn fetch_page(url: &str) -> Result<FetchedPage> {
    let r = get(url, PAGE_ACCEPT, MAX_PAGE_BYTES).await?;
    Ok(FetchedPage { html: decode_text(&r.data).into_owned(), final_url: r.final_url })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_http_urls_are_allowed() {
        assert!(is_http_url("https://example.com/a"));
        assert!(is_http_url(" HTTP://example.com"));
        assert!(!is_http_url("file:///etc/passwd"));
        assert!(!is_http_url("javascript:alert(1)"));
        assert!(!is_http_url("/relatif"));
    }

    #[test]
    fn decodes_utf8_then_windows_1252() {
        assert_eq!(decode_text("é à".as_bytes()), "é à");
        assert_eq!(decode_text(&[0x63, 0x61, 0x66, 0xE9]), "café"); // identique en ISO Latin 1
        assert_eq!(decode_text(&[0x6C, 0x92, 0xE9, 0x74, 0xE9, 0x20, 0x35, 0x80]), "l’été 5€");
    }
}
