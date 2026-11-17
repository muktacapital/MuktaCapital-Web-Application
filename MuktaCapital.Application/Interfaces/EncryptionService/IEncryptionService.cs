using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Application.Interfaces.EncryptionService
{
    public interface IEncryptionService
    {
        string Encrypt(string plainText);
        string Decrypt(string cipherText);
    }
}
