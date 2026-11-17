using Microsoft.Extensions.Configuration;
using MuktaCapital.Application.Interfaces.EncryptionService;
using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;

namespace MuktaCapital.Infrastructure.Security
{
    public class AesEncryptionService : IEncryptionService
    {
        private const int NonceSize = 12;
        private const int TagSize = 16;
        private readonly byte[] _key;

        public AesEncryptionService(IConfiguration configuration)
        {
            var base64Key = configuration["Encryption:Key"]
                ?? throw new InvalidOperationException("Encryption:Key is missing.");

            _key = Convert.FromBase64String(base64Key);
            if (_key.Length != 32)
                throw new InvalidOperationException("Encryption key must be 32 bytes (base64).");
        }

        public string Encrypt(string plainText)
        {
            var plain = Encoding.UTF8.GetBytes(plainText);
            var nonce = RandomNumberGenerator.GetBytes(NonceSize);
            var tag = new byte[TagSize];
            var cipher = new byte[plain.Length];

            using var aes = new AesGcm(_key, TagSize);
            aes.Encrypt(nonce, plain, cipher, tag);

            var result = new byte[NonceSize + TagSize + cipher.Length];
            nonce.CopyTo(result, 0);
            tag.CopyTo(result, NonceSize);
            cipher.CopyTo(result, NonceSize + TagSize);

            return Convert.ToBase64String(result);
        }

        public string Decrypt(string cipherText)
        {
            var data = Convert.FromBase64String(cipherText);

            var nonce = data[..NonceSize];
            var tag = data[NonceSize..(NonceSize + TagSize)];
            var cipher = data[(NonceSize + TagSize)..];
            var plain = new byte[cipher.Length];

            using var aes = new AesGcm(_key, TagSize);
            aes.Decrypt(nonce, cipher, tag, plain);

            return Encoding.UTF8.GetString(plain);
        }
    }
}
