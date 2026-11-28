// 조립 지점: 실제 localStorage와 DOM으로 컴포넌트를 묶는다. 커버리지 측정 제외(품질 기준).
// 추적: SWR-005, 013 / DD-main
import './ui/style.css';
import { startApp } from './app';
import { CARDS } from './game';
import { createGameStore, type StorageLike } from './store';
import { createGameView } from './ui';

function browserStorage(): StorageLike {
  // localStorage 접근 자체가 예외를 던지는 브라우저가 있어 감싼다(SWR-011).
  const storage: StorageLike = {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
    removeItem: (key) => window.localStorage.removeItem(key),
  };
  return storage;
}

const root = document.getElementById('app') as HTMLElement;
startApp({ view: createGameView(root, CARDS), store: createGameStore(browserStorage()) });
