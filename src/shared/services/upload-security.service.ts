import { execFile } from 'child_process';
import { mkdtemp, rm, writeFile } from 'fs/promises';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import { config } from '../../config/index.js';

const execFileAsync = promisify(execFile);
const eicarSignature = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR';

const hasPrefix = (buffer: Buffer, bytes: number[]) => bytes.every((byte, index) => buffer[index] === byte);

export class UploadSecurityService {
  static validateImportFile(buffer: Buffer, mimeType: string) {
    if (!buffer.length) {
      throw new Error('Uploaded file is empty');
    }

    if (buffer.includes(eicarSignature)) {
      throw new Error('Uploaded file failed malware signature validation');
    }

    const isZipBasedOfficeFile = hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    const isLegacyOfficeFile = hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0]);
    const hasNullBytes = buffer.subarray(0, Math.min(buffer.length, 4096)).includes(0);
    const isCsv = mimeType === 'text/csv' || (mimeType === 'application/vnd.ms-excel' && !isLegacyOfficeFile && !isZipBasedOfficeFile);

    if (isCsv && hasNullBytes) {
      throw new Error('CSV upload appears to contain binary data');
    }

    if (mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' && !isZipBasedOfficeFile) {
      throw new Error('XLSX upload failed file signature validation');
    }

    if (mimeType === 'application/vnd.ms-excel' && hasNullBytes && !isLegacyOfficeFile) {
      throw new Error('Excel upload failed file signature validation');
    }
  }

  static async scanWithExternalEngine(buffer: Buffer, originalName: string) {
    if (!config.uploads.scanCommand) {
      return;
    }

    const tempDir = await mkdtemp(path.join(os.tmpdir(), 'safepath-upload-'));
    const safeName = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '_') || 'upload';
    const filePath = path.join(tempDir, safeName);

    try {
      await writeFile(filePath, buffer);
      const [command, ...rawArgs] = config.uploads.scanCommand.split(' ').filter(Boolean);
      const args = rawArgs.length ? rawArgs.map((arg) => arg.replace('{file}', filePath)) : [filePath];
      await execFileAsync(command, args, { timeout: 30_000 });
    } catch (error: any) {
      throw new Error(error?.message || 'Uploaded file failed malware scanning');
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  }
}
