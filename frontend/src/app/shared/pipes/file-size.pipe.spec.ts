import { FileSizePipe } from './file-size.pipe';

describe('FileSizePipe', () => {
  const pipe = new FileSizePipe();

  it('should format bytes, kilobytes, and megabytes', () => {
    expect(pipe.transform(null)).toBe('0 B');
    expect(pipe.transform(512)).toBe('512 B');
    expect(pipe.transform(2048)).toBe('2.0 KB');
    expect(pipe.transform(2 * 1024 * 1024)).toBe('2.00 MB');
  });
});
