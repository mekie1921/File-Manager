import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  detectMediaType,
  formatMediaDuration,
  getPinchScale,
  getMimeFromName,
  nextImageIndex,
} from './mediaSupport.js';

test('detects images by MIME and extension', () => {
  assert.equal(detectMediaType({ name: 'photo.jpg' }), 'image');
  assert.equal(detectMediaType({ name: 'animation', mimeType: 'image/gif' }), 'image');
  assert.equal(detectMediaType({ name: 'poster.webp' }), 'image');
});

test('detects video, audio, PDF, text, and office documents', () => {
  assert.equal(detectMediaType({ name: 'movie.mp4' }), 'video');
  assert.equal(detectMediaType({ name: 'song.flac' }), 'audio');
  assert.equal(detectMediaType({ name: 'manual.PDF' }), 'pdf');
  assert.equal(detectMediaType({ name: 'notes.txt' }), 'text');
  assert.equal(detectMediaType({ name: 'report.docx' }), 'office');
  assert.equal(detectMediaType({ name: 'data.xlsx' }), 'office');
  assert.equal(detectMediaType({ name: 'archive.zip' }), 'unsupported');
  assert.equal(detectMediaType({ name: 'Folder', isDirectory: true }), 'folder');
});

test('provides safe MIME types for supported names', () => {
  assert.equal(getMimeFromName('photo.JPG'), 'image/jpeg');
  assert.equal(getMimeFromName('report.pdf'), 'application/pdf');
  assert.equal(getMimeFromName('notes.txt'), 'text/plain');
  assert.equal(getMimeFromName('unknown.bin'), 'application/octet-stream');
});

test('formats media duration and navigates image collection with wraparound', () => {
  assert.equal(formatMediaDuration(65), '1:05');
  assert.equal(formatMediaDuration(3661), '1:01:01');
  assert.equal(formatMediaDuration(-1), '0:00');
  assert.equal(nextImageIndex(['a', 'b', 'c'], 0, -1), 2);
  assert.equal(nextImageIndex(['a', 'b', 'c'], 2, 1), 0);
  assert.equal(nextImageIndex([], 0, 1), -1);
});

test('scales pinch zoom relative to its starting distance and clamps bounds', () => {
  assert.equal(getPinchScale(1, 100, 150), 1.5);
  assert.equal(getPinchScale(2, 100, 150), 3);
  assert.equal(getPinchScale(1, 100, 10), 1);
  assert.equal(getPinchScale(2, 100, 500), 5);
  assert.equal(getPinchScale(2, 0, 150), 2);
});

test('player screens avoid cleanup calls on released hook-managed players', () => {
  const audioSource = readFileSync(new URL('./AudioPlayerScreen.js', import.meta.url), 'utf8');
  const videoSource = readFileSync(new URL('./VideoPlayerScreen.js', import.meta.url), 'utf8');
  const cleanupPause = /return\s*\(\)\s*=>\s*\{[^}]*player\.pause\(\)/;
  assert.doesNotMatch(audioSource, cleanupPause);
  assert.doesNotMatch(videoSource, cleanupPause);
});

test('Home screen remains focused on storage, files, and recent items', () => {
  const appSource = readFileSync(new URL('./App.js', import.meta.url), 'utf8');
  assert.match(appSource, /Internal storage/);
  assert.match(appSource, /<Text style=\{\[styles\.cardTitle,[\s\S]*Recent/);
  assert.doesNotMatch(appSource, /Private cloud storage/);
  assert.doesNotMatch(appSource, /storageUsed/);
  assert.doesNotMatch(appSource, /TOTAL FILE STORAGE/);
});
