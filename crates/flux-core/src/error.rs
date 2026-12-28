use thiserror::Error;

/// Le texte d'une erreur n'est jamais une phrase mais un code, que l'interface traduit
/// (`errors.codes` dans `src/locales`) : `flux:<code>` ou `flux:<code>|<détail technique>`.
#[derive(Debug, Error)]
pub enum Error {
    #[error("flux:db|{0}")]
    Sql(#[from] rusqlite::Error),
    #[error("flux:plist|{0}")]
    Plist(#[from] plist::Error),
    #[error("flux:json|{0}")]
    Json(#[from] serde_json::Error),
    #[error("flux:io|{0}")]
    Io(#[from] std::io::Error),
    #[error("{}", http_code(.0))]
    Http(#[from] reqwest::Error),
    /// Erreur de flux : codes `feed:not_a_feed`…
    #[error("{0}")]
    Feed(FeedError),
    #[error("flux:{0}")]
    Code(&'static str),
}

fn http_code(e: &reqwest::Error) -> String {
    if e.is_timeout() {
        "flux:net_timeout".into()
    } else if e.is_connect() {
        "flux:net_connect".into()
    } else {
        format!("flux:net|{e}")
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum FeedError {
    InvalidUrl,
    NotAFeed,
    AlreadyExists,
    Http(u16),
}

impl std::fmt::Display for FeedError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            FeedError::InvalidUrl => write!(f, "feed:invalid_url"),
            FeedError::NotAFeed => write!(f, "feed:not_a_feed"),
            FeedError::AlreadyExists => write!(f, "feed:already_exists"),
            FeedError::Http(code) => write!(f, "feed:http:{code}"),
        }
    }
}

impl Error {
    /// Échec dû à l'absence de connexion (et non au flux lui-même).
    pub fn is_offline(&self) -> bool {
        matches!(self, Error::Http(e) if e.is_connect() || e.is_timeout())
    }
}

pub type Result<T> = std::result::Result<T, Error>;
