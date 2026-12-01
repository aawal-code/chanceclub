// People who reported real bugs. Use a plain name, or { name, ig } to link their Instagram.
// Example: export const bugHunters: Hunter[] = ['Karim', { name: 'Mona', ig: 'mona.x' }];
export type Hunter = string | { name: string; ig?: string };
export const bugHunters: Hunter[] = [];
