# ProjetoCommerce — Diretrizes Permanentes de Engenharia & Frontend Craft

Estas regras são **obrigatórias** para qualquer tela, componente ou fluxo de frontend criado ou modificado neste repositório (`ProjetoCommerce`). Sempre aplique os princípios de UX e as micro-interações de alto acabamento abaixo onde fizer sentido, reutilizando os primitivos em `src/components/ui/` e os tokens em `src/app/globals.css`.

---

## 1. Princípios Fundamentais de UI/UX (Sempre Aplicar)

1. **Pulse to Confirm (Confirmação Sensorial)**
   - Nunca faça apenas uma troca seca de texto (`Salvar` → `Salvo`). Ao confirmar ações de persistência/envio, desenhe o checkmark e emita um pulso suave de confirmação.
   - **Primitivo:** `ConfirmPulseButton` (`src/components/ui/ConfirmPulseButton.tsx`).

2. **Expand the Same Element (Continuidade Espacial)**
   - Não destrua um elemento para trocar por outro desconectado. Expanda o próprio container/card no lugar (transição suave de `grid-template-rows` / layout) para o olho do usuário nunca perder a referência.
   - **Primitivo:** `ExpandablePanel` (`src/components/ui/ExpandablePanel.tsx`).

3. **Crossfade Icons with Blur (Morph de Ícones)**
   - Trocas secas de ícone parecem glitch. Sempre faça crossfade entre ícones com `scale` + `blur` + `opacity` (ex.: `Copy ↔ Check`, `Menu ↔ X`, `Lock ↔ Unlock`, `Search ↔ X`).
   - **Primitivo:** `BlurIconSwap` (`src/components/ui/BlurIconSwap.tsx`).

4. **Rubber Band Past the Edge (Resistência Elástica)**
   - Limites rígidos parecem quebrados; resistência elástica parece real. Aplique efeito rubber-band com retorno de mola em faixas horizontais arrastáveis/roláveis e listas com limite.
   - **Primitivo:** `RubberBandContainer` (`src/components/ui/RubberBandContainer.tsx`).

5. **Reveal with Masks (Entradas com Máscara)**
   - Prefira entradas com `clip-path` wipe / máscara em vez de apenas `opacity` fade simples para cabeçalhos, cards em destaque e conteúdo recém-revelado.
   - **Primitivo:** `MaskReveal` (`src/components/ui/MaskReveal.tsx`).

6. **Stage the Focus (Palco de Foco)**
   - Quando um modal, drawer, popover crítico ou compositor em destaque abrir, escureça e suavize o fundo (`dim` + leve `backdrop-blur` / recuo) para que nada dispute atenção com o foco atual.
   - **Primitivo:** `FocusStage` (`src/components/ui/FocusStage.tsx`).

7. **Frequency of Use (Frequência dita a Animação)**
   - **Quanto mais frequente a ação, menos ela deve animar.** Navegação principal, digitação em filtros, seleção de linhas de tabela, atalhos de teclado e cálculos em tempo real devem responder de forma instantânea (0–90 ms). Reserve animações expressivas para momentos de baixa/média frequência (salvar, desbloquear crédito, favoritar, deletar com segurança, trocar abas).

8. **Fitts's Law (Alvos Grandes e Próximos)**
   - Botões primários e ações de fechamento/confirmação devem ter área clicável generosa (mínimo 40–44 px de altura em ações principais) e ficar próximos ao foco visual do usuário, evitando botões minúsculos isolados em cantos distantes.

9. **Hick's Law (Menos Escolhas, Decisões Mais Rápidas)**
   - Enxugue menus contextuais e barras de ação: limite menus suspensos a **3–4 ações essenciais** por contexto. Agrupe ações secundárias em um menu enxuto em vez de poluir cards com excesso de botões concorrentes.

10. **Doherty Threshold (< 400 ms)**
    - Toda interação do usuário deve gerar resposta visual imediata em **menos de 400 ms** (meta: < 100 ms com UI otimista, feedback tátil `active:scale-[0.98]` e atualização instantânea de estado antes de qualquer latência externa).

---

## 2. Micro-Interações High-Craft (Usar os Primitivos do Projeto)

Sempre que um componente se encaixar em um dos casos abaixo, **use o primitivo correspondente em `src/components/ui/`** em vez de elementos HTML crus:

| Caso de Uso | Técnica High-Craft | Componente Reutilizável |
| :--- | :--- | :--- |
| Interruptores / filtros booleanos | **Toggle Squash**: o botão interno estica horizontalmente ao deslizar e pousa redondo. | `SquashToggle` |
| Ações destrutivas (excluir/remover) | **Hold to Confirm**: segurar preenche a barra; soltar cedo drena de volta (evita cliques acidentais). | `HoldToConfirmButton` |
| CTAs principais de destaque | **Magnetic Button**: botão inclina suavemente em direção ao cursor e o rótulo interno inclina um pouco mais (parallax). | `MagneticButton` |
| Abas e controles segmentados | **Tab Pill Glide**: a borda frontal da pílula ativa move primeiro e a borda traseira alcança logo depois (efeito elástico). | `GlideTabs` |
| Carregamento / hidratação | **Skeleton Handoff**: o shimmer do skeleton revela o conteúdo real via wipe contínuo, sem corte seco. | `SkeletonHandoff` |
| Ações com processamento/crédito | **Button to Progress**: o botão se transforma em barra de progresso com % e retorna/evolui ao estado final. | `ProgressMorphButton` |
| Menus de contexto / "mais ações" | **Origin-Aware Menu**: o menu cresce a partir do botão exato clicado (`transform-origin` ancorado ao gatilho). | `OriginAwareMenu` |
| Campos de busca compactos/rápidos | **Search Expand**: a lupa desenrola suavemente no campo de busca e desliza para a lateral. | `ExpandableSearch` |
| Sliders numéricos (margem, alerta) | **Velocity Tilt**: a bolha de valor inclina dinamicamente conforme a velocidade e direção do arraste. | `VelocitySlider` |
| Favoritar / Watchlist | **Liquid Heart**: o coração preenche de baixo para cima como líquido em um copo, balança (slosh) e assenta. | `LiquidHeartButton` |

---

## 3. Regras de Qualidade & Acessibilidade de Motion

- **Reduced Motion:** Todo componente animado deve respeitar `@media (prefers-reduced-motion: reduce)` (já configurado em `src/app/globals.css`).
- **Performance 60fps:** Animar preferencialmente `transform`, `opacity`, `clip-path` e `filter`; evitar animar `top/left/width/height` diretamente quando `transform` ou `grid-template-rows` resolverem melhor.
- **Números financeiros:** Sempre usar `.tabular-nums` em valores monetários, percentuais, contadores e scores para evitar tremor horizontal durante mudanças de valor.
- **Skill detalhada:** Para receitas de implementação, curvas de física e criação de novos primitivos seguindo este padrão, consulte `.agents/skills/frontend-interaction-craft/SKILL.md`.
