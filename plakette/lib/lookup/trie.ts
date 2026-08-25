/**
 * Präfixbaum über die Unterscheidungszeichen. Liegt vollständig im Speicher;
 * eine Auflösung kostet einen Schlüsselzugriff je Zeichen und bleibt damit
 * deutlich unter einem Frame (Budget: 16 ms, Abschnitt 16).
 */

export interface TrieEntry {
  id: string;
  code: string;
}

interface Node<T extends TrieEntry> {
  children: Map<string, Node<T>>;
  /** Einträge, deren Zeichen exakt an diesem Knoten endet. */
  exact: T[];
  /** Anzahl aller Einträge im Teilbaum — erlaubt „gibt es Fortsetzungen?“ in O(1). */
  size: number;
}

function emptyNode<T extends TrieEntry>(): Node<T> {
  return { children: new Map(), exact: [], size: 0 };
}

export class CodeTrie<T extends TrieEntry> {
  private root: Node<T> = emptyNode<T>();

  constructor(entries: Iterable<T> = []) {
    for (const entry of entries) this.insert(entry);
  }

  insert(entry: T): void {
    let node = this.root;
    node.size++;
    for (const ch of entry.code) {
      let next = node.children.get(ch);
      if (!next) {
        next = emptyNode<T>();
        node.children.set(ch, next);
      }
      node = next;
      node.size++;
    }
    node.exact.push(entry);
  }

  private walk(prefix: string): Node<T> | null {
    let node: Node<T> | undefined = this.root;
    for (const ch of prefix) {
      node = node.children.get(ch);
      if (!node) return null;
    }
    return node;
  }

  /** Einträge, deren Zeichen exakt der Eingabe entspricht. */
  exact(code: string): T[] {
    if (!code) return [];
    return this.walk(code)?.exact ?? [];
  }

  /** Gibt es längere Zeichen, die mit der Eingabe beginnen? */
  hasExtensions(prefix: string): boolean {
    const node = this.walk(prefix);
    if (!node) return false;
    return node.size > node.exact.length;
  }

  /** Alle Einträge unterhalb des Präfixes, kürzeste zuerst. */
  withPrefix(prefix: string, limit = 24): T[] {
    const node = this.walk(prefix);
    if (!node) return [];
    const out: T[] = [];
    const queue: Node<T>[] = [node];
    while (queue.length && out.length < limit) {
      const current = queue.shift()!;
      for (const entry of current.exact) {
        out.push(entry);
        if (out.length >= limit) break;
      }
      for (const child of current.children.values()) queue.push(child);
    }
    return out;
  }

  get size(): number {
    return this.root.size;
  }
}
