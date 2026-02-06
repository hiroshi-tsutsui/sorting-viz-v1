
export type SortGenerator = Generator<
  {
    array: number[];
    comparing: number[];
    swapping: number[];
    sorted: number[];
  },
  void,
  unknown
>;

export const bubbleSort = function* (arr: number[]): SortGenerator {
  const array = [...arr];
  const n = array.length;
  const sorted: number[] = [];

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      yield { array: [...array], comparing: [j, j + 1], swapping: [], sorted: [...sorted] };
      if (array[j] > array[j + 1]) {
        [array[j], array[j + 1]] = [array[j + 1], array[j]];
        yield { array: [...array], comparing: [], swapping: [j, j + 1], sorted: [...sorted] };
      }
    }
    sorted.push(n - i - 1);
  }
  // Mark 0 as sorted at the end
  sorted.push(0);
  yield { array: [...array], comparing: [], swapping: [], sorted: [...sorted] };
};

export const mergeSort = function* (arr: number[]): SortGenerator {
  const array = [...arr];
  const n = array.length;
  
  // Helper for yielding state from recursive calls
  function* merge(start: number, mid: number, end: number): SortGenerator {
    let i = start;
    let j = mid + 1;
    const temp: number[] = [];
    
    while (i <= mid && j <= end) {
      yield { array: [...array], comparing: [i, j], swapping: [], sorted: [] };
      if (array[i] <= array[j]) {
        temp.push(array[i++]);
      } else {
        temp.push(array[j++]);
      }
    }
    while (i <= mid) temp.push(array[i++]);
    while (j <= end) temp.push(array[j++]);
    
    // Copy back
    for (let k = 0; k < temp.length; k++) {
      array[start + k] = temp[k];
      yield { array: [...array], comparing: [], swapping: [start + k], sorted: [] };
    }
  }

  function* divide(start: number, end: number): SortGenerator {
    if (start < end) {
      const mid = Math.floor((start + end) / 2);
      yield* divide(start, mid);
      yield* divide(mid + 1, end);
      yield* merge(start, mid, end);
    }
  }

  yield* divide(0, n - 1);
  // All sorted
  yield { array: [...array], comparing: [], swapping: [], sorted: array.map((_, i) => i) };
};

export const quickSort = function* (arr: number[]): SortGenerator {
  const array = [...arr];
  
  function* partition(low: number, high: number): Generator<any, number, any> {
    const pivot = array[high];
    let i = low - 1;
    
    for (let j = low; j < high; j++) {
      yield { array: [...array], comparing: [j, high], swapping: [], sorted: [] };
      if (array[j] < pivot) {
        i++;
        [array[i], array[j]] = [array[j], array[i]];
        yield { array: [...array], comparing: [], swapping: [i, j], sorted: [] };
      }
    }
    [array[i + 1], array[high]] = [array[high], array[i + 1]];
    yield { array: [...array], comparing: [], swapping: [i + 1, high], sorted: [] };
    return i + 1;
  }

  function* sort(low: number, high: number): SortGenerator {
    if (low < high) {
      const pi = yield* partition(low, high);
      yield* sort(low, pi - 1);
      yield* sort(pi + 1, high);
    }
  }

  yield* sort(0, array.length - 1);
  yield { array: [...array], comparing: [], swapping: [], sorted: array.map((_, i) => i) };
};

export const heapSort = function* (arr: number[]): SortGenerator {
  const array = [...arr];
  const n = array.length;
  const sorted: number[] = [];

  function* heapify(n: number, i: number): SortGenerator {
    let largest = i;
    const l = 2 * i + 1;
    const r = 2 * i + 2;

    if (l < n) {
        yield { array: [...array], comparing: [l, largest], swapping: [], sorted: [...sorted] };
        if (array[l] > array[largest]) largest = l;
    }

    if (r < n) {
        yield { array: [...array], comparing: [r, largest], swapping: [], sorted: [...sorted] };
        if (array[r] > array[largest]) largest = r;
    }

    if (largest !== i) {
      [array[i], array[largest]] = [array[largest], array[i]];
      yield { array: [...array], comparing: [], swapping: [i, largest], sorted: [...sorted] };
      yield* heapify(n, largest);
    }
  }

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    yield* heapify(n, i);
  }

  for (let i = n - 1; i > 0; i--) {
    [array[0], array[i]] = [array[i], array[0]];
    yield { array: [...array], comparing: [], swapping: [0, i], sorted: [...sorted] };
    sorted.push(i);
    yield* heapify(i, 0);
  }
  sorted.push(0);
  yield { array: [...array], comparing: [], swapping: [], sorted: array.map((_, i) => i) };
};

// Simplified Radix Sort (LSD)
export const radixSort = function* (arr: number[]): SortGenerator {
  const array = [...arr];
  const max = Math.max(...array);
  
  for (let exp = 1; Math.floor(max / exp) > 0; exp *= 10) {
    const output = new Array(array.length).fill(0);
    const count = new Array(10).fill(0);

    for (let i = 0; i < array.length; i++) {
      yield { array: [...array], comparing: [i], swapping: [], sorted: [] };
      count[Math.floor(array[i] / exp) % 10]++;
    }

    for (let i = 1; i < 10; i++) {
      count[i] += count[i - 1];
    }

    for (let i = array.length - 1; i >= 0; i--) {
      const idx = Math.floor(array[i] / exp) % 10;
      output[count[idx] - 1] = array[i];
      count[idx]--;
      // Visualizing placement is tricky in-place, so we just show the read step mostly
      yield { array: [...array], comparing: [i], swapping: [], sorted: [] };
    }

    for (let i = 0; i < array.length; i++) {
      array[i] = output[i];
      yield { array: [...array], comparing: [], swapping: [i], sorted: [] };
    }
  }
  
  yield { array: [...array], comparing: [], swapping: [], sorted: array.map((_, i) => i) };
};
