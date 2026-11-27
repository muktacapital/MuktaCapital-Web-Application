using MuktaCapital.Infrastructure.Security;
using MuktaCapital.Tests.UnitTests.Helpers;
using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using Xunit;

namespace MuktaCapital.Tests.UnitTests.Security
{
    public class AesEncryptionServiceTests
    {
        private static AesEncryptionService CreateService(string? base64Key = null)
        {
            var values = new Dictionary<string, string?>();
            if (base64Key is not null)
                values["Encryption:Key"] = base64Key;

            return new AesEncryptionService(TestConfig.FromDictionary(values));
        }

        private static AesEncryptionService CreateServiceWithRandomKey() =>
            CreateService(TestConfig.RandomBase64Key(32));

        // ---------- Constructor ----------

        [Fact]
        public void Constructor_MissingKey_Throws()
        {
            Assert.Throws<InvalidOperationException>(() => CreateService(null));
        }

        [Theory]
        [InlineData(16)]
        [InlineData(24)]
        [InlineData(31)]
        [InlineData(33)]
        public void Constructor_KeyNotExactly32Bytes_Throws(int sizeInBytes)
        {
            var key = TestConfig.RandomBase64Key(sizeInBytes);

            Assert.Throws<InvalidOperationException>(() => CreateService(key));
        }

        [Fact]
        public void Constructor_32ByteKey_Works()
        {
            var service = CreateServiceWithRandomKey();

            Assert.NotNull(service);
        }

        // ---------- Encrypt / Decrypt ----------

        [Theory]
        [InlineData("hello")]
        [InlineData("ZERODHA_API_KEY_abc123")]
        [InlineData("पासवर्ड ₹ 123 🔐")]
        public void EncryptThenDecrypt_ReturnsOriginalText(string plainText)
        {
            var service = CreateServiceWithRandomKey();

            var cipher = service.Encrypt(plainText);
            var decrypted = service.Decrypt(cipher);

            Assert.Equal(plainText, decrypted);
        }

        [Fact]
        public void EncryptThenDecrypt_LongText_ReturnsOriginalText()
        {
            var service = CreateServiceWithRandomKey();
            var plainText = new string('a', 5000);

            Assert.Equal(plainText, service.Decrypt(service.Encrypt(plainText)));
        }

        [Fact]
        public void Encrypt_DoesNotLeakPlainText()
        {
            var service = CreateServiceWithRandomKey();

            var cipher = service.Encrypt("my-secret-api-key");

            Assert.DoesNotContain("my-secret-api-key", cipher);
        }

        [Fact]
        public void Encrypt_ReturnsValidBase64()
        {
            var service = CreateServiceWithRandomKey();

            var cipher = service.Encrypt("hello");

            // Layout is nonce (12) + tag (16) + ciphertext, so always longer than 28 bytes
            Assert.True(Convert.FromBase64String(cipher).Length > 28);
        }

        [Fact]
        public void Encrypt_SameTextTwice_GivesDifferentCipherText()
        {
            var service = CreateServiceWithRandomKey();

            var first = service.Encrypt("same-text");
            var second = service.Encrypt("same-text");

            Assert.NotEqual(first, second); // random nonce each time
        }

        [Fact]
        public void Decrypt_WithDifferentKey_Throws()
        {
            var encryptor = CreateServiceWithRandomKey();
            var otherService = CreateServiceWithRandomKey();

            var cipher = encryptor.Encrypt("secret");

            Assert.ThrowsAny<CryptographicException>(() => otherService.Decrypt(cipher));
        }

        [Fact]
        public void Decrypt_WithSameKeyInNewInstance_Works()
        {
            // API and Worker are separate processes sharing one key
            var key = TestConfig.RandomBase64Key(32);
            var cipher = CreateService(key).Encrypt("shared-secret");

            Assert.Equal("shared-secret", CreateService(key).Decrypt(cipher));
        }

        // "secret" = 6 bytes, so layout is: nonce 0-11, tag 12-27, ciphertext 28-33
        [Theory]
        [InlineData(0)]  // nonce
        [InlineData(12)] // tag
        [InlineData(28)] // ciphertext
        public void Decrypt_TamperedData_Throws(int byteIndexToFlip)
        {
            var service = CreateServiceWithRandomKey();
            var data = Convert.FromBase64String(service.Encrypt("secret"));

            data[byteIndexToFlip] ^= 0x01;
            var tampered = Convert.ToBase64String(data);

            Assert.ThrowsAny<CryptographicException>(() => service.Decrypt(tampered));
        }
    }
}
