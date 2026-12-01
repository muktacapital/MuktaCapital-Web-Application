using System;

namespace MuktaCapital.Domain.Entities
{
    public class tblRole
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public bool IsActive { get; set; } = true;

        public ICollection<tblUser> Users { get; set; } = new List<tblUser>();
    }
}
