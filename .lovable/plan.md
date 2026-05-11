## Recados Rápidos

Mensagem pontual de um usuário para outro que abre como pop-up na tela do destinatário em tempo real. Se ele não estiver com o app aberto (ou ignorar), o sininho fica com badge vermelha e o recado pode ser aberto/respondido a partir dali. Resposta dispara o mesmo fluxo no sentido contrário.

### Banco de dados (nova tabela `recados`)

Campos relevantes:
- `de_email`, `de_nome` — autor
- `para_user_id`, `para_email` — destinatário
- `conteudo` — texto do recado (máx. 1000 caracteres)
- `resposta_de` — id do recado original (quando for réplica)
- `lido_em` — timestamp de quando o destinatário marcou como lido
- `created_at`

RLS:
- Destinatário e autor podem ver (`para_user_id = auth.uid()` OU `de_email = jwt email`)
- Qualquer usuário aprovado pode criar (autor sempre é o próprio)
- Apenas destinatário pode marcar como lido (update de `lido_em`)
- Autor pode apagar o próprio recado

Realtime habilitado na tabela.

### UI — Envio ("Recado rápido")

Novo botão "💬 Recado rápido" no header (ao lado do sino) e também no menu de ações mobile (⋮).

Abre dialog com:
- Select com lista de membros aprovados (busca por nome/email — reaproveita `useTeamPresence`)
- Textarea para o recado
- Botão "Enviar"

Feedback via toast ("Recado enviado para Fulano").

### UI — Recebimento

Hook `useRecados` (subscription Realtime filtrando `para_user_id=eq.<meu_id>`):

1. **Pop-up automático**: quando chega um recado novo enquanto o app está aberto, abre um dialog modal sobreposto com:
   - Avatar/nome do remetente + horário
   - Texto do recado
   - Botões: **Fechar** (marca como lido) e **Responder** (abre o dialog de envio já preenchido com o destinatário e marcado como `resposta_de`)
2. **Badge vermelha no sino**: contagem de recados não lidos aparece como badge destacada (estilo já existente em NotificationBell, mas com seção dedicada no topo do popover, fundo vermelho).
3. **Lista no popover do sino**: nova seção "💬 Recados" antes de Aniversários/Compromissos. Clicar em um item abre o mesmo pop-up de leitura.

### Fluxo de resposta

Botão "Responder" no pop-up abre o dialog de envio com:
- Destinatário travado no autor original
- `resposta_de` apontando para o recado lido
- Mesmo comportamento: aparece imediatamente para o outro.

### Detalhes técnicos

- Novos arquivos: `src/components/recados/useRecados.ts`, `RecadoSendDialog.tsx`, `RecadoReadDialog.tsx`, `RecadoButton.tsx` (botão do header).
- Toast `sonner` opcional ao receber novo recado, em paralelo ao pop-up.
- Pop-up usa `Dialog` (shadcn) — fila simples: se chegarem dois recados em sequência, abre um por vez, próximo abre quando o atual é fechado.
- Edição em `NotificationBell.tsx`: aceita `recados` + handlers via context/event para abrir o pop-up de leitura.
- Edição em `src/routes/index.tsx`: monta `<RecadoButton />` no header (desktop e dropdown mobile), monta provider/listener de pop-up no Hub.
- Sem novas dependências.
