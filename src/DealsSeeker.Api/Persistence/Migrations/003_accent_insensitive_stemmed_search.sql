-- Accent-insensitive, stemmed offer search.
--
-- search_text is folded with unaccent so a query typed with or without
-- diacritics finds the same offer, and search_tsv carries both the Spanish and
-- the English stemming configurations for the mixed-language catalogue
-- (OFFERS.SEARCH.SMART.001-R1/R2; the in-memory matcher stays authoritative for
-- strategies, scores and ranking, APP.PERSISTENCE.001-R6).

CREATE EXTENSION IF NOT EXISTS unaccent;

-- unaccent() is only STABLE, so it cannot sit in a generated column or an
-- expression index; this wrapper pins the dictionary and is immutable.
CREATE OR REPLACE FUNCTION public.immutable_unaccent(text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
SET search_path = ''
AS $$ SELECT public.unaccent('public.unaccent', $1) $$;

-- Fold the stored search text at the source (the previous body, now unaccented).
CREATE OR REPLACE FUNCTION public.refresh_offer_search_text() RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    target_offer_id TEXT := COALESCE(NEW.offer_id, OLD.offer_id);
BEGIN
    UPDATE public.offers AS o
    SET search_text = public.immutable_unaccent(BTRIM(CONCAT_WS(' ',
        o.title,
        o.description,
        o.business_name,
        (SELECT STRING_AGG(t.tag, ' ')
         FROM public.offer_tags AS t
         WHERE t.offer_id = target_offer_id))))
    WHERE o.offer_id = target_offer_id;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$;

-- Both language configurations index the same text; the simple configuration
-- (no stemming) missed inflected forms the matcher accepts.
ALTER TABLE offers DROP COLUMN IF EXISTS search_tsv;
ALTER TABLE offers ADD COLUMN search_tsv TSVECTOR
    GENERATED ALWAYS AS (
        TO_TSVECTOR('spanish', search_text) || TO_TSVECTOR('english', search_text)
    ) STORED;
CREATE INDEX IF NOT EXISTS idx_offers_search_tsv ON offers USING GIN (search_tsv);

-- Fold the standing rows too: the trigger above only runs on later writes.
UPDATE public.offers SET title = title;
