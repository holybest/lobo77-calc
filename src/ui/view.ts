// CMP-ui 화면(IF-103). 버튼과 표시를 만들고, 클릭을 핸들러에 한 번씩 알린다.
// click 이벤트만 쓴다(터치·마우스 모두 클릭 한 번 = 이벤트 한 번, SWR-024). 키보드 입력은 받지 않는다(SWR-003).
// 추적: SWR-003, 004, 006, 024, 032, 040, 042 / DD-ui.view
import type { Card, GameState } from '../game';

export type CardHandler = (card: Card) => boolean;
export type NewHandler = () => boolean;

export interface GameView {
  render(state: GameState): boolean;
  onCard(handler: CardHandler): boolean;
  onNew(handler: NewHandler): boolean;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

function buildDisplay(): { panel: HTMLElement; total: HTMLElement; over: HTMLElement } {
  const panel = element('section', 'display');
  const label = element('div', 'label');
  label.textContent = 'LOBO77 SCORE';
  const total = element('output', 'total');
  total.dataset['testid'] = 'total';
  const over = element('div', 'over');
  over.dataset['testid'] = 'over';
  over.textContent = 'GAME OVER';
  over.hidden = true;
  panel.append(label, total, over);
  return { panel, total, over };
}

function buildPad(cards: readonly Card[]): { pad: HTMLElement; newButton: HTMLButtonElement } {
  const pad = element('section', 'pad');
  for (const card of cards) {
    const button = element('button', card < 0 ? 'card minus' : 'card');
    button.type = 'button';
    button.dataset['card'] = String(card);
    button.textContent = String(card);
    pad.append(button);
  }
  const newButton = element('button', 'new');
  newButton.type = 'button';
  newButton.dataset['new'] = '';
  newButton.textContent = 'NEW';
  pad.append(newButton);
  return { pad, newButton };
}

export function createGameView(root: HTMLElement, cards: readonly Card[]): GameView {
  const display = buildDisplay();
  const { pad, newButton } = buildPad(cards);
  root.replaceChildren(display.panel, pad);
  root.classList.add('lobo77');
  let cardHandler: CardHandler = () => false;
  let newHandler: NewHandler = () => false;
  pad.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-card]');
    const handled = target ? cardHandler(Number(target.dataset['card']) as Card) : false;
    return handled;
  });
  newButton.addEventListener('click', () => newHandler());
  const view: GameView = {
    render: (state) => {
      display.total.textContent = String(state.total);
      display.over.hidden = state.status !== 'over';
      root.dataset['status'] = state.status;
      return true;
    },
    onCard: (handler) => {
      cardHandler = handler;
      return true;
    },
    onNew: (handler) => {
      newHandler = handler;
      return true;
    },
  };
  return view;
}
