import { constants } from 'node:fs';
import { access, realpath, stat } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';

export function inside(directory, file) {
  const path = relative(directory, file);
  return path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}

export async function resolveNotesDir(projectRoot, notesDir) {
  if (typeof notesDir !== 'string' || !notesDir.trim()) throw new Error('notesDir must be a non-empty directory path');
  const path = resolve(projectRoot, notesDir);
  try {
    const directory = await realpath(path);
    if (!(await stat(directory)).isDirectory()) throw new Error('not a directory');
    await access(directory, constants.R_OK | constants.X_OK);
    return directory;
  } catch (error) {
    throw new Error(`Cannot read notesDir "${path}": ${error.message}`);
  }
}
