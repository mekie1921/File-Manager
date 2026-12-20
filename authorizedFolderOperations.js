function requireValidChildName(name) {
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.trim() === '.' ||
    name.trim() === '..' ||
    /[\\/]/.test(name) ||
    /[\u0000-\u001f]/.test(name)
  ) {
    throw new Error('Enter a valid name without path separators or control characters.');
  }
  return name.trim();
}

function ensureUniqueName(name, entries) {
  if (entries.some((entry) => entry.name === name)) {
    throw new Error(`An item named "${name}" already exists in this folder.`);
  }
}

export function listAuthorizedDirectory(directoryUri, Directory) {
  const directory = new Directory(directoryUri);
  return directory.list().map((item) => {
    const isDirectory = item instanceof Directory;
    const info = item.info();
    if (!info.exists) {
      throw new Error('A listed item is no longer available. Refresh the folder and try again.');
    }
    if (!item.name) {
      throw new Error('The document provider did not return an item name.');
    }
    return {
      id: item.uri,
      uri: item.uri,
      name: item.name,
      isDirectory,
      size: info.size || 0,
      modifiedAt: info.modificationTime || info.lastModified || 0,
      mimeType: isDirectory ? null : item.type || null,
      path: directoryUri,
      storageKind: 'authorized-folder',
    };
  });
}

export async function createAuthorizedFolder(storageAccessFramework, directoryUri, requestedName, entries) {
  const name = requireValidChildName(requestedName);
  ensureUniqueName(name, entries);
  return storageAccessFramework.makeDirectoryAsync(directoryUri, name);
}

export async function deleteAuthorizedItem(storageAccessFramework, item) {
  await storageAccessFramework.deleteAsync(item.uri);
}

export async function copyFileIntoAuthorizedFolder(
  File,
  Directory,
  sourceUri,
  destinationUri,
  requestedName,
  entries
) {
  const name = requireValidChildName(requestedName);
  ensureUniqueName(name, entries);
  const source = new File(sourceUri);
  const destination = new File(new Directory(destinationUri), name);
  await source.copy(destination);
}

export function parentBreadcrumbs(stack, uri) {
  const uriIndex = stack.findIndex((entry) => entry.uri === uri);
  return uriIndex < 0 ? stack : stack.slice(0, uriIndex + 1);
}

export function nextAuthorizedAvailableName(name, entries) {
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.trim() === '.' ||
    name.trim() === '..' ||
    /[\\/]/.test(name) ||
    /[\u0000-\u001f]/.test(name)
  ) {
    throw new Error('Enter a valid name without path separators or control characters.');
  }
  const validName = name.trim();
  const existingNames = new Set(entries.map((entry) => entry.name));
  if (!existingNames.has(validName)) return validName;
  const dotIndex = validName.lastIndexOf('.');
  const baseName = dotIndex > 0 ? validName.slice(0, dotIndex) : validName;
  const extension = dotIndex > 0 ? validName.slice(dotIndex) : '';
  for (let index = 1; index < 10000; index += 1) {
    const candidate = `${baseName} (${index})${extension}`;
    if (!existingNames.has(candidate)) return candidate;
  }
  throw new Error('Could not allocate a unique destination name.');
}

export async function copyAuthorizedFile(
  File,
  Directory,
  source,
  destinationDirectoryUri,
  entries
) {
  const name = nextAuthorizedAvailableName(source.name, entries);
  const destination = new File(new Directory(destinationDirectoryUri), name);
  await new File(source.uri).copy(destination);
  const destinationInfo = destination.info();
  if (!destinationInfo.exists) {
    throw new Error('The authorized-folder copy could not be verified.');
  }
  return { uri: destination.uri, name };
}

export async function copyAppFolderToAuthorizedFolder(
  fs,
  File,
  Directory,
  storageAccessFramework,
  sourceUri,
  destinationDirectoryUri,
  entries
) {
  const sourceInfo = await fs.getInfoAsync(sourceUri);
  if (!sourceInfo.exists || !sourceInfo.isDirectory) {
    throw new Error('The source folder is no longer available.');
  }
  const sourceName = sourceUri.endsWith('/')
    ? sourceUri.slice(0, -1).split('/').at(-1)
    : sourceUri.split('/').at(-1);
  const name = nextAuthorizedAvailableName(sourceName, entries);
  const destinationDirectoryUriResolved =
    await storageAccessFramework.makeDirectoryAsync(destinationDirectoryUri, name);
  const destinationDirectory = new Directory(destinationDirectoryUriResolved);
  const sourceDirectory = sourceUri.endsWith('/') ? sourceUri : `${sourceUri}/`;
  const copyDirectory = async (directoryUri, targetDirectoryUri) => {
    const names = await fs.readDirectoryAsync(directoryUri);
    for (const childName of names) {
      const childUri = `${directoryUri.endsWith('/') ? directoryUri : `${directoryUri}/`}${childName}`;
      const childInfo = await fs.getInfoAsync(childUri);
      if (!childInfo.exists) continue;
      if (childInfo.isDirectory) {
        const childDirectoryUriResolved =
          await storageAccessFramework.makeDirectoryAsync(targetDirectoryUri, childName);
        const childDirectory = new Directory(childDirectoryUriResolved);
        await copyDirectory(`${childUri}/`, childDirectory.uri);
      } else {
        const sourceFile = new File(childUri);
        const destinationFile = new File(new Directory(targetDirectoryUri), childName);
        await sourceFile.copy(destinationFile);
        if (!destinationFile.info().exists) {
          throw new Error(`The authorized-folder copy could not verify "${childName}".`);
        }
      }
    }
  };
  await copyDirectory(sourceDirectory, destinationDirectory.uri);
  if (!destinationDirectory.info().exists) {
    throw new Error('The authorized-folder folder copy could not be verified.');
  }
  return { uri: destinationDirectory.uri, name };
}

export async function copyAuthorizedFolderToApp(
  fs,
  File,
  Directory,
  sourceUri,
  destinationDirectoryUri,
  entries
) {
  const sourceDirectory = new Directory(sourceUri);
  if (!sourceDirectory.exists) {
    throw new Error('The authorized source folder is no longer available.');
  }
  const name = entries.some((entry) => entry.name === sourceDirectory.name)
    ? `${sourceDirectory.name} (copy)`
    : sourceDirectory.name;
  const destinationUri = `${destinationDirectoryUri.endsWith('/') ? destinationDirectoryUri : `${destinationDirectoryUri}/`}${name}`;
  await fs.makeDirectoryAsync(destinationUri, { intermediates: true });
  const copyDirectory = async (directory, targetUri) => {
    for (const item of directory.list()) {
      if (item instanceof Directory) {
        const childTarget = `${targetUri.endsWith('/') ? targetUri : `${targetUri}/`}${item.name}`;
        await fs.makeDirectoryAsync(childTarget, { intermediates: true });
        await copyDirectory(item, childTarget);
      } else {
        const bytes = await item.bytes();
        const destinationFile = new File(targetUri, item.name);
        destinationFile.create();
        destinationFile.write(bytes);
        if (!destinationFile.exists) {
          throw new Error(`The app copy could not verify "${item.name}".`);
        }
      }
    }
  };
  await copyDirectory(sourceDirectory, destinationUri);
  const destinationInfo = await fs.getInfoAsync(destinationUri);
  if (!destinationInfo.exists) {
    throw new Error('The app folder copy could not be verified.');
  }
  return destinationUri;
}
