import type { RecursionTree } from './types.js'
import { api } from '../../lib/api.js'

export function exportJSON(tree: RecursionTree) {
  const blob = new Blob([JSON.stringify(tree, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${tree.meta.title.replace(/\s+/g, '_') || 'tree'}.rtree.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function importJSON(): Promise<RecursionTree> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) return reject(new Error('No file'))
      const reader = new FileReader()
      reader.onload = e => {
        try {
          resolve(JSON.parse(e.target!.result as string))
        } catch {
          reject(new Error('Invalid JSON'))
        }
      }
      reader.readAsText(file)
    }
    input.click()
  })
}

export function exportPNG(canvas: HTMLCanvasElement, title: string) {
  const url = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `${title.replace(/\s+/g, '_') || 'tree'}.png`
  a.click()
}

export async function saveToAPI(
  tree: RecursionTree,
  questionId?: number | null,
  existingId?: number | null
): Promise<number> {
  if (existingId) {
    const updated = await api.visualiser.update(existingId, {
      title: tree.meta.title,
      tree_json: JSON.stringify(tree),
      question_id: questionId ?? null,
    })
    return updated.id
  }
  const created = await api.visualiser.create({
    title: tree.meta.title,
    tree_json: JSON.stringify(tree),
    question_id: questionId ?? null,
  })
  return created.id
}

export async function loadFromAPI(id: number): Promise<RecursionTree> {
  const vis = await api.visualiser.get(id)
  return JSON.parse(vis.tree_json) as RecursionTree
}
