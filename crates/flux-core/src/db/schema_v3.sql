-- Schéma v3 : téléchargements conditionnels et articles nettoyés.

-- Ce que le serveur a donné avec la dernière version lue du flux : on le lui renvoie, et il répond
-- « rien de neuf » (304) au lieu d'envoyer tout le fichier.
ALTER TABLE feeds ADD COLUMN etag TEXT;
ALTER TABLE feeds ADD COLUMN last_modified TEXT;

-- Articles supprimés par l'ancienneté mais que leur flux propose encore. Sans date, rien d'autre ne
-- permettrait de savoir qu'ils ne sont pas nouveaux. `ident` : la clé de l'article sans l'adresse du flux.
CREATE TABLE pruned_articles (
    feed_id INTEGER NOT NULL REFERENCES feeds(id) ON DELETE CASCADE,
    ident   TEXT NOT NULL,
    PRIMARY KEY (feed_id, ident)
);
