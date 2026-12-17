-- Pin the search path of the offer search-text trigger function.
--
-- The function previously ran with the caller's search path, so an object in an
-- earlier schema could shadow the unqualified tables it references (Supabase
-- advisor: "Function Search Path Mutable"). The body is otherwise unchanged:
-- table references are schema-qualified and the path is empty, keeping only
-- pg_catalog (always implicitly available) for built-in functions.

CREATE OR REPLACE FUNCTION public.refresh_offer_search_text() RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    target_offer_id TEXT := COALESCE(NEW.offer_id, OLD.offer_id);
BEGIN
    UPDATE public.offers AS o
    SET search_text = BTRIM(CONCAT_WS(' ',
        o.title,
        o.description,
        o.business_name,
        (SELECT STRING_AGG(t.tag, ' ')
         FROM public.offer_tags AS t
         WHERE t.offer_id = target_offer_id)))
    WHERE o.offer_id = target_offer_id;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$;
