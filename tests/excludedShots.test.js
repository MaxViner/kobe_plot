import test from 'node:test';
import assert from 'node:assert/strict';

// persist-обёртка стора обращается к localStorage. В Node его
// нет, поэтому подставляем минимальный мок до импорта модуля.
const memoryStorage = () => {
  const store = new Map();

  return {
    getItem: (key) =>
      store.has(key) ? store.get(key) : null,
    setItem: (key, value) => {
      store.set(key, String(value));
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
};

globalThis.localStorage = memoryStorage();

const { useExcludedShotsStore } = await import(
  '../src/stores/useExcludedShotsStore.js'
);

const resetStore = () => {
  useExcludedShotsStore.setState({
    excludedByTargetId: {},
    datasetSignature: null,
  });
};

test('toggleShot добавляет и убирает id выстрела', () => {
  resetStore();
  const { toggleShot } = useExcludedShotsStore.getState();

  toggleShot('240-1', 'shot-a');
  toggleShot('240-1', 'shot-b');

  assert.deepEqual(
    useExcludedShotsStore.getState().excludedByTargetId[
      '240-1'
    ],
    ['shot-a', 'shot-b'],
  );

  toggleShot('240-1', 'shot-a');

  assert.deepEqual(
    useExcludedShotsStore.getState().excludedByTargetId[
      '240-1'
    ],
    ['shot-b'],
  );

  // Последняя точка убирает ключ целиком, а не оставляет
  // пустой массив.
  toggleShot('240-1', 'shot-b');

  assert.equal(
    useExcludedShotsStore.getState().excludedByTargetId[
      '240-1'
    ],
    undefined,
  );
});

test('toggleShot игнорирует пустые аргументы', () => {
  resetStore();
  const { toggleShot } = useExcludedShotsStore.getState();

  toggleShot(null, 'shot-a');
  toggleShot('240-1', null);
  toggleShot('', '');

  assert.deepEqual(
    useExcludedShotsStore.getState().excludedByTargetId,
    {},
  );
});

test('исключения независимы между мишенями', () => {
  resetStore();
  const { toggleShot, clearTarget } =
    useExcludedShotsStore.getState();

  toggleShot('240-1', 'shot-a');
  toggleShot('241-1', 'shot-b');

  clearTarget('240-1');

  const state = useExcludedShotsStore.getState();

  assert.equal(state.excludedByTargetId['240-1'], undefined);
  assert.deepEqual(state.excludedByTargetId['241-1'], [
    'shot-b',
  ]);
});

test('clearAll сбрасывает все исключения', () => {
  resetStore();
  const { toggleShot, clearAll } =
    useExcludedShotsStore.getState();

  toggleShot('240-1', 'shot-a');
  toggleShot('241-1', 'shot-b');
  clearAll();

  assert.deepEqual(
    useExcludedShotsStore.getState().excludedByTargetId,
    {},
  );
});

test('syncDataset сохраняет исключения для того же файла и сбрасывает для нового', () => {
  resetStore();
  const { toggleShot, syncDataset } =
    useExcludedShotsStore.getState();

  syncDataset('shots.csv|613|a|b');
  toggleShot('240-1', 'shot-a');

  // Тот же датасет — исключения на месте.
  syncDataset('shots.csv|613|a|b');

  assert.deepEqual(
    useExcludedShotsStore.getState().excludedByTargetId[
      '240-1'
    ],
    ['shot-a'],
  );

  // Другой файл — исключения не должны переехать.
  syncDataset('other.csv|20|x|y');

  assert.deepEqual(
    useExcludedShotsStore.getState().excludedByTargetId,
    {},
  );
});
