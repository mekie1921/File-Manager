import assert from 'node:assert/strict';
import test from 'node:test';
import { openAndroidFile } from './androidFileOpening.js';
import {
  appDirectoryBreadcrumbs,
  copyLocalItem,
  createLocalFolder,
  formatLocalFileDetails,
  importLocalFile,
  listLocalFilesRecursively,
  matchesSearch,
  moveLocalItem,
  nextAvailableName,
  openWithCompatibleApp,
  parentDirectoryUri,
  renameLocalItem,
  sortEntries,
  visibleSelectedItems,
} from './fileManagerOperations.js';

function createFileSystem() {
  const files = new Map();
  const directories = new Set(['file:///documents/PocketFiles/']);

  return {
    files,
    directories,
    async deleteAsync(uri) {
      if (files.has(uri)) {
        files.delete(uri);
        return;
      }
      if (directories.has(uri) || directories.has(`${uri}/`)) {
        const prefix = uri.endsWith('/') ? uri : `${uri}/`;
        for (const directory of [...directories]) {
          if (directory === prefix || directory.startsWith(prefix)) directories.delete(directory);
        }
        for (const file of [...files.keys()]) {
          if (file.startsWith(prefix)) files.delete(file);
        }
      }
    },
    async getInfoAsync(uri) {
      return { exists: files.has(uri) || directories.has(uri) || directories.has(`${uri}/`), isDirectory: directories.has(uri) || directories.has(`${uri}/`), size: files.get(uri)?.length || 0 };
    },
    async makeDirectoryAsync(uri) {
      if (directories.has(uri) || files.has(uri)) throw new Error('Destination exists');
      directories.add(uri.endsWith('/') ? uri : `${uri}/`);
    },
    async copyAsync({ from, to }) {
      if (!files.has(from)) throw new Error(`Missing source: ${from}`);
      if (files.has(to) || directories.has(to)) throw new Error(`Destination exists: ${to}`);
      files.set(to, files.get(from));
    },
    async moveAsync({ from, to }) {
      if (!files.has(from) && !directories.has(from)) throw new Error(`Missing source: ${from}`);
      if (files.has(to) || directories.has(to)) throw new Error(`Destination exists: ${to}`);
      if (files.has(from)) {
        files.set(to, files.get(from));
        files.delete(from);
      } else {
        directories.delete(from);
        directories.add(to);
      }
    },
    async readDirectoryAsync(uri) {
      const prefix = uri.endsWith('/') ? uri : `${uri}/`;
      const children = new Set();
      for (const path of [...files.keys(), ...directories]) {
        if (!path.startsWith(prefix) || path === prefix) continue;
        const rest = path.slice(prefix.length);
        const name = rest.split('/')[0];
        children.add(name);
      }
      return [...children];
    },
  };
}

test('folder creation, import, and rename update the next directory listing', async () => {
  const fs = createFileSystem();
  const root = 'file:///documents/PocketFiles/';
  const source = 'file:///cache/picked.txt';
  fs.files.set(source, 'picked contents');

  await createLocalFolder(fs, root, 'Reports');
  assert.deepEqual(await fs.readDirectoryAsync(root), ['Reports']);

  const importedUri = await importLocalFile(fs, source, root, 'picked.txt');
  assert.equal(fs.files.get(importedUri), 'picked contents');
  assert.deepEqual((await fs.readDirectoryAsync(root)).sort(), ['Reports', 'picked.txt']);

  const renamedUri = await renameLocalItem(
    fs,
    { uri: importedUri },
    root,
    'renamed.txt'
  );
  assert.equal(fs.files.get(renamedUri), 'picked contents');
  assert.equal(fs.files.has(importedUri), false);
  assert.deepEqual((await fs.readDirectoryAsync(root)).sort(), ['Reports', 'renamed.txt']);
});

test('import copies Android-granted content URIs without modifying the source', async () => {
  const fs = createFileSystem();
  const source = 'content://provider/shared/document/42';
  const destination = 'file:///documents/PocketFiles/shared.pdf';
  fs.files.set(source, 'shared contents');

  const savedUri = await importLocalFile(fs, source, 'file:///documents/PocketFiles/', 'shared.pdf');

  assert.equal(savedUri, destination);
  assert.equal(fs.files.get(savedUri), 'shared contents');
  assert.equal(fs.files.get(source), 'shared contents');
});

test('nested folder navigation and breadcrumbs stay within the absolute app-storage URI', () => {
  const root = 'file:///documents/PocketFiles/';
  const nested = `${root}Reports/2026/`;
  assert.equal(parentDirectoryUri(nested, root), `${root}Reports/`);
  assert.equal(parentDirectoryUri(`${root}Reports/`, root), root);
  assert.equal(parentDirectoryUri(root, root), null);
  assert.equal(parentDirectoryUri('file:///documents/Elsewhere/', root), null);
  assert.deepEqual(appDirectoryBreadcrumbs(nested, root), [
    { name: 'Home', uri: root },
    { name: 'Reports', uri: `${root}Reports/` },
    { name: '2026', uri: nested },
  ]);
});

test('recursive local listing includes nested files with their real parent paths', async () => {
  const fs = createFileSystem();
  const root = 'file:///documents/PocketFiles/';
  fs.directories.add(`${root}Pictures/`);
  fs.files.set(`${root}top.txt`, 'top');
  fs.files.set(`${root}Pictures/photo.jpg`, 'image');
  const files = await listLocalFilesRecursively(fs, root);
  assert.deepEqual(
    files.map(({ name, path }) => ({ name, path })).sort((a, b) => a.name.localeCompare(b.name)),
    [
      { name: 'photo.jpg', path: `${root}Pictures/` },
      { name: 'top.txt', path: root },
    ]
  );
});

test('create, import, and rename reject invalid names and existing destinations', async () => {
  const fs = createFileSystem();
  const root = 'file:///documents/PocketFiles/';
  fs.files.set('file:///cache/source.txt', 'source');
  fs.files.set(`${root}existing.txt`, 'existing');

  await assert.rejects(createLocalFolder(fs, root, '../outside'), /valid name/);
  await assert.rejects(createLocalFolder(fs, root, 'existing.txt'), /already exists/);
  await assert.rejects(importLocalFile(fs, 'file:///cache/source.txt', root, 'existing.txt'), /already exists/);
  await assert.rejects(
    renameLocalItem(fs, { uri: 'file:///cache/source.txt' }, root, 'existing.txt'),
    /already exists/
  );
  assert.equal(fs.files.get(`${root}existing.txt`), 'existing');
});

test('copies files and folders safely and generates duplicate names', async () => {
  const fs = createFileSystem();
  const root = 'file:///documents/PocketFiles/';
  fs.files.set(`${root}report.txt`, 'report');
  fs.files.set(`${root}existing.txt`, 'existing');
  fs.directories.add(`${root}Project/`);
  fs.files.set(`${root}Project/a.txt`, 'a');

  assert.equal(nextAvailableName('report.txt', [{ name: 'report.txt' }]), 'report (1).txt');
  const copiedFile = await copyLocalItem(
    fs,
    { uri: `${root}report.txt`, name: 'report.txt', isDirectory: false },
    root,
    [{ name: 'report.txt' }]
  );
  assert.equal(copiedFile, `${root}report (1).txt`);
  assert.equal(fs.files.get(copiedFile), 'report');

  const copiedFolder = await copyLocalItem(
    fs,
    { uri: `${root}Project/`, name: 'Project', isDirectory: true },
    root,
    [{ name: 'Project' }]
  );
  assert.equal(copiedFolder, `${root}Project (1)`);
  assert.equal(fs.files.get(`${root}Project (1)/a.txt`), 'a');
});

test('rejects copying or moving a folder into itself or a descendant', async () => {
  const fs = createFileSystem();
  const root = 'file:///documents/PocketFiles/';
  const folder = `${root}Project/`;
  fs.directories.add(folder);
  fs.directories.add(`${folder}nested/`);

  await assert.rejects(
    copyLocalItem(
      fs,
      { uri: folder, name: 'Project', isDirectory: true },
      folder,
      []
    ),
    /cannot be copied or moved into itself/
  );

  await assert.rejects(
    moveLocalItem(
      fs,
      { uri: folder, name: 'Project', isDirectory: true },
      `${folder}nested/`,
      []
    ),
    /cannot be copied or moved into itself/
  );
});

test('moves only delete the source after the destination copy is verified', async () => {
  const fs = createFileSystem();
  const root = 'file:///documents/PocketFiles/';
  const destination = `${root}Archive/`;
  fs.directories.add(destination);
  fs.files.set(`${root}move.txt`, 'move me');

  const moved = await moveLocalItem(
    fs,
    { uri: `${root}move.txt`, name: 'move.txt', isDirectory: false },
    destination,
    []
  );
  assert.equal(moved, `${destination}move.txt`);
  assert.equal(fs.files.get(moved), 'move me');
  assert.equal(fs.files.has(`${root}move.txt`), false);

  fs.files.set(`${root}copy-failure.txt`, 'keep source');
  fs.copyAsync = async () => {
    throw new Error('copy failed');
  };
  await assert.rejects(
    moveLocalItem(
      fs,
      { uri: `${root}copy-failure.txt`, name: 'copy-failure.txt', isDirectory: false },
      destination,
      []
    ),
    /copy failed/
  );
  assert.equal(fs.files.get(`${root}copy-failure.txt`), 'keep source');
});

test('provides file details without exposing unsupported folder size', () => {
  assert.deepEqual(
    formatLocalFileDetails({
      name: 'photo.JPG',
      uri: 'file:///documents/PocketFiles/photo.JPG',
      size: 2048,
      modifiedAt: 1234,
      isDirectory: false,
    }),
    {
      name: 'photo.JPG',
      type: 'JPG',
      size: 2048,
      location: 'file:///documents/PocketFiles/photo.JPG',
      modifiedAt: 1234,
    }
  );
  assert.equal(
    formatLocalFileDetails({ name: 'Folder', uri: 'file:///Folder/', isDirectory: true }).size,
    null
  );
  assert.throws(() => formatLocalFileDetails(null), /unavailable/);
});

test('sorting preserves the input list while sorting by name, size, date, or type', () => {
  const entries = [
    { id: 'b', name: 'B.txt', size: 3, modifiedAt: 10, type: 'TXT' },
    { id: 'a', name: 'A.jpg', size: 9, modifiedAt: 20, type: 'JPG' },
  ];
  assert.deepEqual(sortEntries(entries, 'name').map(({ id }) => id), ['a', 'b']);
  assert.deepEqual(sortEntries(entries, 'size').map(({ id }) => id), ['a', 'b']);
  assert.deepEqual(sortEntries(entries, 'date').map(({ id }) => id), ['a', 'b']);
  assert.deepEqual(sortEntries(entries, 'type').map(({ id }) => id), ['a', 'b']);
  assert.deepEqual(entries.map(({ id }) => id), ['b', 'a']);
});

test('search is case-insensitive and visible selections exclude hidden items', () => {
  assert.equal(matchesSearch('Quarterly Report.PDF', 'report'), true);
  assert.equal(matchesSearch('Quarterly Report.PDF', 'image'), false);
  assert.equal(matchesSearch('anything', ''), true);

  const visible = [{ id: 'shown' }, { id: 'also-shown' }];
  assert.deepEqual(
    visibleSelectedItems(visible, ['hidden', 'shown']),
    [{ id: 'shown' }]
  );
});

test('opens only Android content URIs and grants the receiving app read access', async () => {
  let request;
  const result = await openWithCompatibleApp(
    'content://com.pocketfiles.app.FileSystemFileProvider/cache/report.pdf',
    'application/pdf',
    async (...args) => {
      request = args;
      return { resultCode: -1 };
    }
  );

  assert.deepEqual(request, [
    'android.intent.action.VIEW',
    {
      data: 'content://com.pocketfiles.app.FileSystemFileProvider/cache/report.pdf',
      type: 'application/pdf',
      flags: 1,
    },
  ]);
  assert.deepEqual(result, { resultCode: -1 });
  await assert.rejects(
    openWithCompatibleApp('file:///documents/report.pdf', 'application/pdf', async () => {}),
    /content URI/
  );
});

test('keeps file opening explicitly unavailable outside the Android implementation', async () => {
  await assert.rejects(openAndroidFile(), /Android app only/);
});
