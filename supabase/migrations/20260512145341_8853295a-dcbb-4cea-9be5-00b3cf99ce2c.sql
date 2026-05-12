
DROP TRIGGER IF EXISTS chat_groups_set_created_by_trg ON public.chat_groups;
DROP TRIGGER IF EXISTS chat_groups_add_creator_trg ON public.chat_groups;

CREATE TRIGGER chat_groups_set_created_by_trg
BEFORE INSERT ON public.chat_groups
FOR EACH ROW
EXECUTE FUNCTION public.chat_groups_set_created_by();

CREATE TRIGGER chat_groups_add_creator_trg
AFTER INSERT ON public.chat_groups
FOR EACH ROW
EXECUTE FUNCTION public.chat_groups_add_creator();
