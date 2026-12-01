
namespace MuktaCapital.Domain.Entities
{
    public class tblUser
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Email { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public bool IsActive { get; set; } = true;
        public Guid RoleId { get; set; }
        public tblRole? Role { get; set; }
        public DateTime CreatedAtUtc { get; set; }
    }
}
