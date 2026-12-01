

namespace MuktaCapital.Domain.Constants
{
    public static class RoleIds
    {
        public static readonly Guid Admin = new("9d2f6a1e-3c4b-4f8a-8b1d-5e7a2c9f0a01");
        public static readonly Guid Trader = new("9d2f6a1e-3c4b-4f8a-8b1d-5e7a2c9f0a02");
        public static readonly Guid Viewer = new("9d2f6a1e-3c4b-4f8a-8b1d-5e7a2c9f0a03");
    }

    public static class RoleNames
    {
        public const string Admin = "Admin";
        public const string Trader = "Trader";
        public const string Viewer = "Viewer";
    }
}
