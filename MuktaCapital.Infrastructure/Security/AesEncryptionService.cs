using Microsoft.Extensions.Configuration;
using MuktaCapital.Application.Interfaces.EncryptionService;
using System.Security.Cryptography;
using System.Text;

namespace MuktaCapital.Infrastructure.Security
{
    /// <summary>
    /// Author: Raviraj Bhosale Date: 2026-11-18
    /// Provides secure encryption and decryption functionality using
    /// the AES-256-GCM authenticated encryption algorithm.
    /// </summary>
    /// <remarks>
    /// The encryption key is loaded from application configuration
    /// and must be exactly 32 bytes long.
    /// Each encryption operation generates a unique random nonce.
    /// </remarks>
    public class AesEncryptionService : IEncryptionService
    {
        /// <summary>
        /// Specifies the size of the AES-GCM nonce in bytes.
        /// </summary>
        private const int NonceSize = 12;

        /// <summary>
        /// Specifies the size of the AES-GCM authentication tag in bytes.
        /// </summary>
        private const int TagSize = 16;

        /// <summary>
        /// Stores the 256-bit encryption key used for AES-GCM operations.
        /// </summary>
        private readonly byte[] _key;

        /// <summary>
        /// Initializes a new instance of the <see cref="AesEncryptionService"/> class.
        /// </summary>
        /// <param name="configuration">
        /// Application configuration containing the Base64-encoded encryption key
        /// under the <c>Encryption:Key</c> setting.
        /// </param>
        /// <exception cref="InvalidOperationException">
        /// Thrown when the encryption key is missing or does not contain exactly
        /// 32 bytes after Base64 decoding.
        /// </exception>
        /// <exception cref="FormatException">
        /// Thrown when the configured encryption key is not a valid Base64 string.
        /// </exception>
        public AesEncryptionService(IConfiguration configuration)
        {
            var base64Key = configuration["Encryption:Key"]
                ?? throw new InvalidOperationException("Encryption:Key is missing.");

            _key = Convert.FromBase64String(base64Key);
            if (_key.Length != 32)
                throw new InvalidOperationException("Encryption key must be 32 bytes (base64).");
        }

        /// <summary>
        /// Encrypts the specified plain text using AES-256-GCM.
        /// </summary>
        /// <param name="plainText">
        /// The plain text string to encrypt.
        /// </param>
        /// <returns>
        /// A Base64-encoded string containing the nonce, authentication tag,
        /// and encrypted cipher text.
        /// </returns>
        /// <remarks>
        /// A new cryptographically secure random nonce is generated for every
        /// encryption operation. The resulting data is arranged in the following
        /// order: nonce, authentication tag, and cipher text.
        /// </remarks>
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

        /// <summary>
        /// Decrypts the specified Base64-encoded cipher text using AES-256-GCM.
        /// </summary>
        /// <param name="cipherText">
        /// The Base64-encoded encrypted data containing the nonce,
        /// authentication tag, and cipher text.
        /// </param>
        /// <returns>
        /// The original plain text string after successful decryption
        /// and authentication.
        /// </returns>
        /// <remarks>
        /// The input data is expected to contain the nonce first,
        /// followed by the authentication tag and encrypted cipher text.
        /// AES-GCM verifies the authentication tag before returning
        /// the decrypted plain text.
        /// </remarks>
        /// <exception cref="FormatException">
        /// Thrown when the input is not a valid Base64 string.
        /// </exception>
        /// <exception cref="CryptographicException">
        /// Thrown when the encrypted data is invalid, incomplete,
        /// or fails authentication.
        /// </exception>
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
