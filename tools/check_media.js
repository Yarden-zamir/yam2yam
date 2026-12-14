// Playwright evaluates this in the local journal. Use the real SDK with synthetic file and row replies.
async (existingId) => {
  function check(ok, message) { if (!ok) throw new Error(message); }
  const canvas = document.createElement('canvas');
  const png = await new Promise(resolve => canvas.toBlob(resolve));
  const makeBitmap = window.createImageBitmap;
  const close = ImageBitmap.prototype.close;
  let decoded = 0, closed = 0;
  window.createImageBitmap = async input => {
    decoded++;
    // Chrome lacks native HEIC decoding. Supply the pixels and keep the original container for EXIF.
    return makeBitmap(input.type === 'image/heif' ? canvas : input);
  };
  ImageBitmap.prototype.close = function () { closed++; close.call(this); };

  const send = window.fetch;
  // Skip the retry delays. The ZIP test exercises the real timer.
  const delay = window.setTimeout;
  window.setTimeout = (fn, ms, ...args) => delay(fn, ms === 1500 ? 0 : ms, ...args);
  const input = document.querySelector('#en .upload input');
  const list = document.querySelector('#en .uplist');
  let mode, sent, deleted, attempts, saved, finished;
  window.fetch = async (url, init) => {
    if (url === '/_kitshn/uploads' && init?.method === 'POST') {
      const id = String(sent.push(init.body.type));
      return Response.json({id, url: '/_kitshn/uploads/' + id});
    }
    if (init?.method === 'DELETE') {
      deleted.push(url.split('/').pop());
      return new Response(null, {status: 204});
    }
    if (!String(url).startsWith('/_kitshn/data/photos')) return send(url, init);
    if (init.method === 'POST') {
      attempts++;
      saved = JSON.parse(init.body);
      if (mode === 'exists') return Response.json({error: {code: 'exists'}}, {status: 409});
      if (mode === 'ok') return Response.json({data: saved});
      return Response.json({error: {message: 'row creation failed'}}, {status: mode === 'rejected' ? 413 : 503});
    }
    if (url.includes('/photos?')) {
      finished();
      return Response.json({rows: []});
    }
    if (mode === 'duplicate') return Response.json({data: {}});
    if (attempts && (mode === 'unknown' || mode === 'exists')) return new Response('', {status: 502});
    if (attempts && mode === 'race') return Response.json({data: {file: '/other'}});
    return new Response('', {status: 404});
  };

  async function upload(test, file) {
    mode = test;
    sent = []; deleted = []; attempts = decoded = closed = 0;
    list.replaceChildren();
    const data = new DataTransfer();
    data.items.add(file);
    input.files = data.files;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(test + ' timed out')), 12000);
      finished = () => { clearTimeout(timer); resolve(); };
      input.dispatchEvent(new Event('change'));
    });
    check(closed === decoded, test + ' left a bitmap open');
    return list.firstElementChild.textContent;
  }

  // Make the lightbox neighbor a clip. Navigation must not start an image fetch for it.
  const tile = document.querySelector('#en .tile[data-photo="' + existingId + '"]');
  const gallery = tile.closest('.gallery');
  const current = gallery._list.find(p => p.id === existingId);
  gallery._list = [current, {id: 'clip', kind: 'video', file: '/clip.mp4'}];
  const Image = window.Image;
  const preload = [];
  window.Image = class extends Image { set src(url) { preload.push(url); } };
  tile.click();
  window.Image = Image;
  check(!document.querySelector('#lightbox').hidden && !preload.includes('/clip.mp4'), 'video preload');
  document.querySelector('[data-lb="close"]').click();

  const picture = new File([png], 'renamed.png', {type: 'image/png'});
  await upload('duplicate', picture);
  check(!decoded && !sent.length, 'a live duplicate was decoded');
  const duplicate = await upload('exists', picture);
  check(attempts === 1 && duplicate.includes('already here') && deleted.join() === '1,2,3', 'concurrent duplicate cleanup');
  for (const test of ['rejected', 'missing', 'unknown', 'race']) {
    const result = await upload(test, picture);
    check(attempts === (test === 'rejected' ? 1 : 3) && decoded === 1 && sent.length === 3, test + ' attempt count');
    check(deleted.join() === (test === 'unknown' ? '' : '1,2,3'), test + ' cleanup');
    check(result.includes(test === 'race' ? 'already here' : 'row creation failed'), test + ' result');
  }

  const encode = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = callback => callback(null);
  check((await upload('resize', picture)).includes('JPEG') && decoded === 1 && !sent.length, 'resize failure');
  HTMLCanvasElement.prototype.toBlob = encode;

  // Synthetic HEIF item with little-endian TIFF, DateTimeOriginal and two GPS rationals.
  const bytes = new Uint8Array(192), view = new DataView(bytes.buffer);
  function tag(offset, id, type, count, value) {
    view.setUint16(offset, id, true); view.setUint16(offset + 2, type, true);
    view.setUint32(offset + 4, count, true); view.setUint32(offset + 8, value, true);
  }
  bytes.set([73,73,42,0,8,0,0,0,2]);
  tag(10, 0x8769, 4, 1, 38); tag(22, 0x8825, 4, 1, 56);
  bytes[38] = 1; tag(40, 0x9003, 2, 20, 112);
  bytes[56] = 4;
  tag(58, 1, 2, 2, 83); tag(70, 2, 5, 3, 132);
  tag(82, 3, 2, 2, 69); tag(94, 4, 5, 3, 156);
  bytes.set(new TextEncoder().encode('2026:01:02 03:04:05'), 112);
  [10, 30, 0, 20, 15, 0].forEach((n, i) => { bytes[132 + i * 8] = n; bytes[136 + i * 8] = 1; });
  const photo = new File(['\0\0\0\x10ftypmif1\0\0\0\0', 'Exif\0\0', bytes], 'test.heif', {type: 'image/heif'});
  await upload('ok', photo);
  check(saved.taken === '2026-01-02T03:04:05' && saved.lat === -10.5 && saved.lon === 20.25, 'HEIF EXIF');

  // Record a short local clip. File pickers sometimes report a generic type.
  const stream = canvas.captureStream(10);
  const recorder = new MediaRecorder(stream, {mimeType: 'video/webm'});
  const video = new Promise(resolve => { recorder.ondataavailable = e => resolve(e.data); });
  recorder.start();
  for (let i = 1; i <= 5; i++) {
    canvas.getContext('2d').fillRect(0, 0, i, i);
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  recorder.stop();
  const blob = await video;
  stream.getTracks().forEach(track => track.stop());
  await upload('ok', new File([blob], 'clip.webm', {type: 'application/octet-stream'}));
  check(sent[2] === 'video/webm' && saved.kind === 'video' && decoded === 1, 'video MIME or poster');
}
