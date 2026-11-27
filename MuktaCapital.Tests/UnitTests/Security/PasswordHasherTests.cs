using MuktaCapital.Infrastructure.Security;
using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using Xunit;

namespace MuktaCapital.Tests.UnitTests.Security
{
    public class PasswordHasherTests
    {
        private readonly PasswordHasher _hasher = new();

        [Fact]
        public void Hash_DoesNotReturnPlainPassword()
        {
            var hash = _hasher.Hash("Password@123");

            Assert.NotEqual("Password@123", hash);
            Assert.DoesNotContain("Password@123", hash);
        }

        [Fact]
        public void Hash_HasExpectedFormat()
        {
            var hash = _hasher.Hash("Password@123");

            var parts = hash.Split('.');
            Assert.Equal(3, parts.Length);

            // Iterations should never drop below a sane security floor
            Assert.True(int.Parse(parts[0]) >= 100_000);
            Assert.Equal(16, Convert.FromBase64String(parts[1]).Length); // salt
            Assert.Equal(32, Convert.FromBase64String(parts[2]).Length); // derived key
        }

        [Fact]
        public void Hash_SamePasswordTwice_GivesDifferentHashes()
        {
            var first = _hasher.Hash("Password@123");
            var second = _hasher.Hash("Password@123");

            Assert.NotEqual(first, second); // random salt
        }

        [Fact]
        public void Verify_CorrectPassword_ReturnsTrue()
        {
            var hash = _hasher.Hash("Password@123");

            Assert.True(_hasher.Verify("Password@123", hash));
        }

        [Fact]
        public void Verify_WrongPassword_ReturnsFalse()
        {
            var hash = _hasher.Hash("Password@123");

            Assert.False(_hasher.Verify("Password@124", hash));
        }

        [Fact]
        public void Verify_IsCaseSensitive()
        {
            var hash = _hasher.Hash("Password@123");

            Assert.False(_hasher.Verify("password@123", hash));
        }

        [Theory]
        [InlineData("")]
        [InlineData("not-a-hash")]
        [InlineData("a.b")]
        [InlineData("abc.def.ghi")] // iterations part is not a number
        public void Verify_MalformedHash_ReturnsFalse(string badHash)
        {
            Assert.False(_hasher.Verify("Password@123", badHash));
        }

        [Fact]
        public void Verify_HashMadeWithOlderIterationCount_StillWorks()
        {
            // Iterations are stored inside the hash, so raising the iteration count later
            // must not lock out existing users.
            var salt = RandomNumberGenerator.GetBytes(16);
            var key = Rfc2898DeriveBytes.Pbkdf2("Password@123", salt, 1000, HashAlgorithmName.SHA256, 32);
            var legacyHash = $"1000.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(key)}";

            Assert.True(_hasher.Verify("Password@123", legacyHash));
            Assert.False(_hasher.Verify("Wrong@123", legacyHash));
        }
    }
}
