using System;
using System.Collections.Generic;
using System.Text;

namespace MuktaCapital.Application.Interfaces.PasswordHasher
{
    public interface IPasswordHasher
    {
        string Hash(string password);
        bool Verify(string password, string hash);
    }
}
