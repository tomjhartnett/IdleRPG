/**
 * Memoization utilities for performance optimization
 * Caches expensive computed values to avoid recalculation
 */

/**
 * Simple memoization decorator for methods with no arguments
 */
export function Memoize() {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.get;
    if (!originalMethod) {
      throw new Error('@Memoize can only be used on getters');
    }

    const cacheKey = `__memoized_${propertyKey}`;
    const invalidateKey = `__memoized_${propertyKey}_invalid`;

    descriptor.get = function (this: any) {
      // Check if we have a cached value and it's still valid
      if (this[cacheKey] !== undefined && !this[invalidateKey]) {
        return this[cacheKey];
      }

      // Compute and cache the value
      const value = originalMethod.apply(this);
      this[cacheKey] = value;
      this[invalidateKey] = false;

      return value;
    };

    return descriptor;
  };
}

/**
 * Invalidate memoized values
 * Call this when dependent data changes
 */
export function invalidateMemoized(target: any, propertyKeys: string[]): void {
  for (const key of propertyKeys) {
    const invalidateKey = `__memoized_${key}_invalid`;
    target[invalidateKey] = true;
  }
}

/**
 * Memoize a function with arguments (using JSON.stringify for key)
 */
export function memoizeFunction<T extends (...args: any[]) => any>(fn: T): T {
  const cache = new Map<string, ReturnType<T>>();

  return ((...args: Parameters<T>): ReturnType<T> => {
    const key = JSON.stringify(args);

    if (cache.has(key)) {
      return cache.get(key)!;
    }

    const result = fn(...args);
    cache.set(key, result);

    return result;
  }) as T;
}

/**
 * Time-based memoization (cache expires after TTL milliseconds)
 */
export function MemoizeWithTTL(ttlMs: number) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.get;
    if (!originalMethod) {
      throw new Error('@MemoizeWithTTL can only be used on getters');
    }

    const cacheKey = `__memoized_ttl_${propertyKey}`;
    const timestampKey = `__memoized_ttl_${propertyKey}_ts`;

    descriptor.get = function (this: any) {
      const now = Date.now();
      const lastUpdate = this[timestampKey] || 0;

      // Check if cache is still valid
      if (this[cacheKey] !== undefined && (now - lastUpdate) < ttlMs) {
        return this[cacheKey];
      }

      // Compute and cache the value
      const value = originalMethod.apply(this);
      this[cacheKey] = value;
      this[timestampKey] = now;

      return value;
    };

    return descriptor;
  };
}

/**
 * Debounced computation - only recompute after N ms of no changes
 */
export class DebouncedCompute<T> {
  private timer: any;
  private cachedValue?: T;

  constructor(
    private computeFn: () => T,
    private delayMs: number = 100
  ) {}

  getValue(forceImmediate: boolean = false): T | undefined {
    if (forceImmediate) {
      this.cancelPending();
      this.cachedValue = this.computeFn();
      return this.cachedValue;
    }

    return this.cachedValue;
  }

  invalidate(): void {
    this.cancelPending();
    this.timer = setTimeout(() => {
      this.cachedValue = this.computeFn();
    }, this.delayMs);
  }

  private cancelPending(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}

/**
 * LRU Cache for expensive computations with limited memory
 */
export class LRUCache<K, V> {
  private cache = new Map<K, V>();
  private accessOrder: K[] = [];

  constructor(private maxSize: number = 100) {}

  get(key: K): V | undefined {
    const value = this.cache.get(key);

    if (value !== undefined) {
      // Move to end (most recently used)
      this.accessOrder = this.accessOrder.filter(k => k !== key);
      this.accessOrder.push(key);
    }

    return value;
  }

  set(key: K, value: V): void {
    // If key exists, remove it from access order
    if (this.cache.has(key)) {
      this.accessOrder = this.accessOrder.filter(k => k !== key);
    }

    this.cache.set(key, value);
    this.accessOrder.push(key);

    // Evict least recently used if over capacity
    while (this.accessOrder.length > this.maxSize) {
      const lruKey = this.accessOrder.shift()!;
      this.cache.delete(lruKey);
    }
  }

  clear(): void {
    this.cache.clear();
    this.accessOrder = [];
  }

  get size(): number {
    return this.cache.size;
  }
}

