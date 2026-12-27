/** The smaller scenes, in the order the page shows them. */
export const smallSceneNames = ['horse', 'boat', 'coins', 'foliage'] as const
export type SmallSceneName = typeof smallSceneNames[number]

/** The canvas on the page that shows each of them. Vue adds and removes them, the scene draws on them. */
export const sceneSlots = new Map<SmallSceneName, HTMLCanvasElement>()
