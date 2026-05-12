## Acessibilidade e responsividade do cabeçalho do ChatPanel

**Em `src/components/chat/ChatPanel.tsx`**

- Substituir o `SheetContent` padrão pela versão sem o botão X embutido (ou ocultar o `SheetClose` interno) e renderizar **nossos próprios botões** no header — assim eliminamos a sobreposição com o ícone de Configurações.
- Cabeçalho responsivo:
  - Padding `p-3 sm:p-4 pb-2`, `gap-1 sm:gap-2`.
  - Título com `truncate` e `text-base sm:text-lg`.
  - Container dos ações (Configurações + Fechar) em um `flex items-center gap-1 shrink-0`.
- Botões (Configurações e Fechar):
  - `aria-label` explícito ("Configurações de notificação" / "Fechar chat").
  - `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none`.
  - Tamanho mínimo de toque `h-9 w-9` em mobile, `sm:h-8 sm:w-8` no desktop, com hit area separada (`gap-1`).
  - `title` igual ao `aria-label`.
- O botão Fechar dispara `onClose()` (mesmo handler do `Sheet`).

## Grupos de chat

### Banco de dados (migration)

1. Nova tabela **`chat_groups`**:
   - `id`, `name`, `description`, `created_by` (email), `created_at`, `updated_at`.
2. Nova tabela **`chat_group_members`**:
   - `group_id` (FK → chat_groups), `user_email`, `role` ('admin' | 'member'), `joined_at`.
   - PK composta `(group_id, user_email)`.
3. Adicionar coluna **`group_id uuid`** em `chat_messages` (nullable). `channel`/`dm_*`/`group_id` continuam mutuamente exclusivos.
4. RLS:
   - `chat_groups`: `SELECT` para autenticados que sejam membros (ou criador); `INSERT` para autenticados (criador = jwt email); `UPDATE/DELETE` apenas para `role='admin'` em `chat_group_members`.
   - `chat_group_members`: `SELECT` por membros do mesmo grupo; `INSERT/DELETE` apenas por admins do grupo; `INSERT` inicial pelo criador (via trigger).
   - `chat_messages`: ampliar policies de SELECT/UPDATE para também permitir quando `group_id` pertence a um grupo do qual o usuário é membro (via função `SECURITY DEFINER` `is_group_member(group_id, email)`).
   - INSERT em `chat_messages` exige `group_id IS NULL` **ou** `is_group_member(group_id, jwt email)`.
5. Trigger: ao criar um `chat_groups`, inserir o criador em `chat_group_members` como `admin`.
6. Habilitar realtime para `chat_groups` e `chat_group_members`.

### Tipagem e dados (frontend)

- `src/components/chat/types.ts`:
  - Estender `ChatScope` para `{ kind: "group"; groupId: string }`.
  - Atualizar `scopeKey` e `readKey` (`chat_read_group_<email>_<groupId>`).
  - Adicionar `ChatOpenDetail` para grupos.
- `src/components/chat/useChat.ts`:
  - Em `useChatMessages`, ramo para `kind === "group"` filtrando por `group_id`.
  - Em `sendChatMessage`, setar `group_id` e zerar `channel`/`dm_*`.
  - Novo hook `useChatGroups()` que carrega grupos do usuário + membros, com realtime nas duas tabelas.
  - Funções: `createGroup({ name, description, members })`, `addGroupMember`, `removeGroupMember`, `leaveGroup`, `deleteGroup`, `renameGroup`.

### UI

- `src/components/chat/ChatPanel.tsx`:
  - Tabs vira `grid-cols-3`: `# Geral`, `👥 Grupos`, `💬 DMs`.
  - Nova `GroupList` análoga a `DmList`: lista grupos do usuário com último preview/contagem não lida, botão **"+ Novo grupo"** no topo.
  - Ao abrir um grupo → reaproveitar `ChannelView` com `scope={ kind: "group", groupId }` (header mostra nome do grupo + botão "Gerenciar").
- Novo `src/components/chat/GroupDialog.tsx`:
  - Criar grupo: nome, descrição, multi-select de membros (a partir de `useTeamPresence`).
  - Gerenciar grupo (apenas admin): renomear, adicionar/remover membros, sair, excluir.
- `useAllChatMessages` e `ChatButton`: incluir mensagens de grupos na contagem total não lida e nas notificações OS/toast (com scope `{ kind: "group", groupId }`).
- Mentions `@nome` continuam funcionando dentro do grupo, restritas aos membros.

### Detalhes técnicos

- Função SQL `public.is_group_member(_group_id uuid, _email text) returns boolean` `SECURITY DEFINER` para evitar recursão em RLS.
- Função SQL `public.has_group_role(_group_id uuid, _email text, _role text)` análoga, para admin.
- Constraint em `chat_messages`:
  ```sql
  CHECK (
    (channel IS NOT NULL)::int +
    (dm_from IS NOT NULL OR dm_to IS NOT NULL)::int +
    (group_id IS NOT NULL)::int = 1
  )
  ```
  Caso a tabela já tenha dados, criar como `NOT VALID` ou ajustar conforme estado.
- Realtime: `ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_groups, public.chat_group_members;`