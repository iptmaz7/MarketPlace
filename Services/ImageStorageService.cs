using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;

namespace Marketplace.Services;

public sealed class ImageStorageService(IWebHostEnvironment environment, ILogger<ImageStorageService> logger)
{
    private readonly string uploadsPath = Path.Combine(environment.WebRootPath, "uploads");

    public void TryDelete(string? url)
    {
        if (url is null || !url.StartsWith("/uploads/", StringComparison.Ordinal)) return;
        var name = url["/uploads/".Length..];
        if (Path.GetFileName(name) != name || Path.GetExtension(name) is not (".png" or ".jpg")
            || !Guid.TryParseExact(Path.GetFileNameWithoutExtension(name), "N", out _)) return;

        try
        {
            File.Delete(Path.Combine(uploadsPath, name));
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            logger.LogWarning(ex, "Could not delete image {Image}", name);
        }
    }

    public async Task<string> SaveAsync(
        IFormFile image,
        CancellationToken cancellationToken)
    {
        if (image is null || image.Length == 0)
        {
            throw new ArgumentException("Выбери изображение.");
        }

        const long maxSize = 5 * 1024 * 1024;

        if (image.Length > maxSize)
        {
            throw new ArgumentException(
                "Размер изображения не должен превышать 5 МБ.");
        }

        await using var input = image.OpenReadStream();

        var header = new byte[8];
        int bytesRead = 0;

        while (bytesRead < header.Length)
        {
            int read = await input.ReadAsync(
                header.AsMemory(bytesRead),
                cancellationToken);

            if (read == 0)
            {
                break;
            }

            bytesRead += read;
        }

        bool isJpeg = bytesRead >= 3
            && header[0] == 0xFF
            && header[1] == 0xD8
            && header[2] == 0xFF;

        bool isPng = bytesRead == 8
            && header.AsSpan().SequenceEqual(
                new byte[]
                {
                    0x89, 0x50, 0x4E, 0x47,
                    0x0D, 0x0A, 0x1A, 0x0A
                });

        if (!isJpeg && !isPng)
        {
            throw new ArgumentException(
                "Разрешены только изображения JPEG и PNG.");
        }

        Directory.CreateDirectory(uploadsPath);

        var extension = isJpeg ? ".jpg" : ".png";
        var fileName = $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(uploadsPath, fileName);

        try
        {
            await using var output = new FileStream(
                filePath,
                FileMode.CreateNew,
                FileAccess.Write,
                FileShare.None,
                bufferSize: 81920,
                useAsync: true);

            // Сохраняем уже прочитанные байты.
            await output.WriteAsync(
                header.AsMemory(0, bytesRead),
                cancellationToken);

            await input.CopyToAsync(output, cancellationToken);
        }
        catch
        {
            if (File.Exists(filePath))
            {
                File.Delete(filePath);
            }

            throw;
        }

        return $"/uploads/{fileName}";
    }
}
