import { BadRequestException } from '@nestjs/common';
import { StatusService } from './status.service';
import type { SessionService } from '../session/session.service';
import type { StatusPostOptions } from '../../engine/interfaces/whatsapp-engine.interface';

describe('StatusService media validation', () => {
  const engine = { postImageStatus: jest.fn(), postVideoStatus: jest.fn() };
  const sessionService = { getEngine: jest.fn(() => engine) } as unknown as SessionService;
  const service = new StatusService(sessionService);
  const options = { recipients: ['6281@c.us'] } as StatusPostOptions;

  beforeEach(() => jest.clearAllMocks());

  it('rejects an image status with neither url nor base64 (400, never reaches the engine)', async () => {
    await expect(service.postImageStatus('s', {}, options)).rejects.toBeInstanceOf(BadRequestException);
    expect(engine.postImageStatus).not.toHaveBeenCalled();
  });

  it('rejects a video status whose media source is an empty string', async () => {
    await expect(service.postVideoStatus('s', { url: '' }, options)).rejects.toBeInstanceOf(BadRequestException);
    expect(engine.postVideoStatus).not.toHaveBeenCalled();
  });

  it('forwards a url-backed image status to the engine with the resolved data', async () => {
    engine.postImageStatus.mockResolvedValue({ statusId: 'X' });
    await service.postImageStatus('s', { url: 'https://example.com/i.png' }, options);
    expect(engine.postImageStatus).toHaveBeenCalledWith(
      { mimetype: 'image/jpeg', data: 'https://example.com/i.png' },
      options,
    );
  });

  it('prefers url over base64 and defaults the video mimetype', async () => {
    engine.postVideoStatus.mockResolvedValue({ statusId: 'Y' });
    await service.postVideoStatus('s', { base64: 'AAAA' }, options);
    expect(engine.postVideoStatus).toHaveBeenCalledWith({ mimetype: 'video/mp4', data: 'AAAA' }, options);
  });
});
