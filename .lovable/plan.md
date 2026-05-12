## Objetivo

Integrar as tarefas (`tarefas`) na tira de dias da Agenda, de modo que cada tarefa apareça no card do dia correspondente ao seu `prazo`, junto com os compromissos. A seção separada "Tarefas" abaixo da agenda deixa de existir como bloco isolado — o gerenciamento passa a acontecer pelo card do dia.

## Mudanças de UX

1. **Card do dia (DayStrip)**
   - Hoje mostra até 3 pontinhos de compromissos + contador `+N`.
   - Passa a mostrar também indicador de tarefas: um pequeno ícone `✓` (ou quadradinho) com contagem de tarefas pendentes do dia.
   - Tarefas atrasadas (prazo < hoje e não concluídas) aparecem todas agrupadas no card de **HOJE** com destaque visual (cor de alerta).
   - Tarefas sem prazo não aparecem no strip — ficam num acesso rápido (ver item 4).

2. **Diálogo do dia (`DayAppointmentsDialog`)**
   - Ganha duas seções: "Compromissos" (atual) e "Tarefas".
   - Lista as tarefas com prazo naquele dia + atrasadas (apenas no card de hoje).
   - Cada tarefa: checkbox para concluir, badge de prioridade, responsável, ações editar/excluir (criador) e concluir (criador ou responsável).
   - Botão "Nova tarefa" ao lado de "Novo compromisso", abrindo `TarefaDialog` com a data pré-preenchida.

3. **Remoção da `TarefasSection` solta**
   - O bloco que hoje aparece abaixo do DayStrip é removido de `AgendaSection`.
   - O hook `useTarefas` e o `TarefaDialog` continuam — apenas mudam os pontos de uso.

4. **Acesso a tarefas sem prazo / visão geral**
   - Adiciona botão extra na barra do DayStrip: `✓ Tarefas` (ao lado de "Próximos 10").
   - Abre um diálogo simples reaproveitando a UI de listagem da `TarefasSection` atual, focado em tarefas sem prazo + concluídas recentes.

## Mudanças técnicas

- `useTarefas.ts`: sem alterações de API. Já expõe `items`, `toggleConcluida`, `createTarefa`, `updateTarefa`, `deleteTarefa`.
- Novo helper `groupTarefasByDay(items)` em `src/components/agenda/utils.ts` (ou colocado em `useTarefas.ts`) que retorna `Map<string, Tarefa[]>` por `ymd(prazo)` e uma lista separada de `overdue`.
- `DayStrip.tsx`:
  - Aceita novas props: `tarefasByDay: Map<string, Tarefa[]>`, `overdueTarefas: Tarefa[]`.
  - Renderiza um indicador de tarefas no card (ex.: `✓ N` em cor `text-primary` ou `text-destructive` quando atrasadas em hoje).
- `DayAppointmentsDialog.tsx`:
  - Aceita `tarefas: Tarefa[]`, `overdueTarefas: Tarefa[]` (apenas hoje), `currentEmail`, callbacks `onToggleTarefa`, `onEditTarefa`, `onDeleteTarefa`, `onAddTarefa(date)`.
  - Renderiza nova seção abaixo dos compromissos.
- `AgendaSection.tsx`:
  - Remove `<TarefasSection />`.
  - Usa `useTarefas()` e passa dados para `DayStrip` e `DayAppointmentsDialog`.
  - Gerencia estado de `editingTarefa` e abertura de `TarefaDialog` com data inicial.
  - Adiciona estado e diálogo "Tarefas gerais" (sem prazo).
- `TarefaDialog.tsx`: aceita `initialDate` (opcional) para pré-preencher o prazo.

## Arquivos afetados

- editar: `src/components/agenda/AgendaSection.tsx`
- editar: `src/components/agenda/DayStrip.tsx`
- editar: `src/components/agenda/DayAppointmentsDialog.tsx`
- editar: `src/components/agenda/TarefaDialog.tsx` (suporte a `initialDate`)
- editar: `src/components/agenda/useTarefas.ts` (helper de agrupamento) ou `utils.ts`
- remover uso de: `src/components/agenda/TarefasSection.tsx` (mantido como diálogo de "Tarefas gerais" reaproveitado, ou substituído por novo componente enxuto)

Sem mudanças no banco — a tabela `tarefas` já tem `prazo`, `prioridade`, `responsavel_email`, `concluida`.

## Critérios de aceitação

- Criar tarefa com prazo em um dia X faz aparecer indicador `✓` no card desse dia.
- Clicar no dia abre o diálogo já com a tarefa listada e permite concluir/editar/excluir conforme permissão.
- Tarefas atrasadas e não concluídas aparecem destacadas no card de HOJE.
- Botão "Nova tarefa" dentro do diálogo do dia cria tarefa já com o prazo daquele dia.
- O bloco "Tarefas" que existia abaixo do DayStrip não aparece mais; um botão "✓ Tarefas" no topo dá acesso à lista geral.