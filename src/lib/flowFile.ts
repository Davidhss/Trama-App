import { Unzip, UnzipInflate, strFromU8 } from 'fflate';
export const acceptFiles = '.docx,.pdf,.txt,.md,.srt,.vtt,.csv,.json';
export const maxText = 180000;

export async function readFlowFile(file: File) {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!ext || !acceptFiles.split(',').includes('.' + ext))
    throw Error('Formato não suportado. Use DOCX, PDF ou texto.');
  if (!file.size || file.size > 2 * 1024 * 1024)
    throw Error('Escolha um arquivo não vazio de até 2 MB.');
  if (ext === 'pdf') {
    if (!(await file.slice(0, 5).text()).startsWith('%PDF-')) throw Error('PDF inválido.');
    const pdf = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = () => reject(Error('Não foi possível abrir o PDF.'));
      reader.readAsDataURL(file);
    });
    return { pdf, text: '' };
  }
  let text = '';
  if (ext === 'docx') {
    try {
      const chunks: Uint8Array[] = [];
      let size = 0;
      const zip = new Unzip((entry) => {
        if (entry.name !== 'word/document.xml') return;
        entry.ondata = (err, bytes) => {
          size += bytes.length;
          if (err || size > 8000000) throw Error();
          chunks.push(bytes.slice());
        };
        entry.start();
      });
      zip.register(UnzipInflate);
      const bytes = new Uint8Array(await file.arrayBuffer());
      for (let i = 0; i < bytes.length; i += 4096)
        zip.push(bytes.subarray(i, i + 4096), i + 4096 >= bytes.length);
      const xmlBytes = new Uint8Array(size);
      let offset = 0;
      for (const c of chunks) {
        xmlBytes.set(c, offset);
        offset += c.length;
      }
      const xml = strFromU8(xmlBytes);
      if (!xml || xml.includes('<!DOCTYPE')) throw Error();
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      if (doc.querySelector('parsererror')) throw Error();
      text = Array.from(doc.getElementsByTagNameNS('*', 'p'), (p) =>
        Array.from(p.getElementsByTagNameNS('*', 't'), (t) => t.textContent).join(''),
      ).join('\n');
    } catch {
      throw Error(
        'DOCX inválido, protegido ou extenso demais. Exporte como TXT ou cole o trecho desejado.',
      );
    }
  } else text = await file.text();
  text = text.trim();
  if (!text || text.includes('\0')) throw Error('Sem texto legível. Use texto UTF-8 ou um PDF.');
  if (text.length > maxText) throw Error('O texto ultrapassa 180 mil caracteres. Divida em partes.');
  return { text, pdf: '' };
}
