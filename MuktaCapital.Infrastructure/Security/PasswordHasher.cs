using MuktaCapital.Application.Interfaces.PasswordHasher;
using System.Security.Cryptography;

namespace MuktaCapital.Infrastructure.Security
{
    /// <summary>
    /// Author: Raviraj Bhosale Date: 2026-11-18
    /// Provides secure password hashing and verification using PBKDF2
    /// with SHA-256, a randomly generated salt, and configurable iterations.
    /// Implements the IPasswordHasher interface.
    /// </summary>
    public class PasswordHasher : IPasswordHasher
    {
        /// <summary>
        /// Defines the size of the randomly generated salt in bytes.
        /// </summary>
        private const int SaltSize = 16;

        /// <summary>
        /// Defines the derived password key size in bytes.
        /// </summary>
        private const int KeySize = 32;

        /// <summary>
        /// Defines the number of PBKDF2 iterations used for password hashing.
        /// </summary>
        private const int Iterations = 600_000;

        /// <summary>
        /// Generates a secure password hash using PBKDF2 with SHA-256.
        /// Creates a random salt and derives a cryptographic key
        /// using the configured iteration count.
        /// Stores the iteration count, salt, and derived key
        /// in a Base64-encoded string format.
        /// </summary>
        /// <param name="password">The plain-text password to be hashed.</param>
        /// <returns>A formatted password hash containing iteration count, salt, and derived key.</returns>
        public string Hash(string password)
        {
            var salt = RandomNumberGenerator.GetBytes(SaltSize);

            var key = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, HashAlgorithmName.SHA256, KeySize);

            return $"{Iterations}.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(key)}";
        }

        /// <summary>
        /// Verifies a plain-text password against its previously generated hash.
        /// Extracts the stored iteration count, salt, and expected key,
        /// then derives a new key using PBKDF2 with SHA-256.
        /// Compares both keys using a constant-time comparison
        /// to reduce timing attack risks.
        /// </summary>
        /// <param name="password">The plain-text password to verify.</param>
        /// <param name="hash">The previously stored formatted password hash.</param>
        /// <returns>True if the password matches the stored hash; otherwise, false.</returns>
        public bool Verify(string password, string hash)
        {
            var parts = hash.Split('.');

            if (parts.Length != 3 || !int.TryParse(parts[0], out var iterations))
                return false;

            var salt = Convert.FromBase64String(parts[1]);
            var expected = Convert.FromBase64String(parts[2]);

            var actual = Rfc2898DeriveBytes.Pbkdf2(
                password, salt, iterations, HashAlgorithmName.SHA256, expected.Length);

            return CryptographicOperations.FixedTimeEquals(actual, expected);
        }
    }
}
