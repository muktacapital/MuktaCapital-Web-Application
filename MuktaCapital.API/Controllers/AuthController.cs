using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MuktaCapital.Application.Interfaces;
using System.Security.Claims;
using MuktaCapital.Application.DTOs.AuthDtos;

namespace MuktaCapital.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController(IAuthService auth) : ControllerBase
    {
        [HttpPost("register")]
        [AllowAnonymous]
        public async Task<IActionResult> Register(RegisterRequest request, CancellationToken ct)
        {
            var result = await auth.RegisterAsync(request, ct);
            return result.Success ? Ok(result.Data) : BadRequest(new { error = result.Error });
        }

        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<IActionResult> Login(LoginRequest request, CancellationToken ct)
        {
            var result = await auth.LoginAsync(request, ct);
            return result.Success ? Ok(result.Data) : Unauthorized(new { error = result.Error });
        }

        [HttpPost("refresh")]
        [AllowAnonymous]
        public async Task<IActionResult> Refresh(RefreshTokenRequest request, CancellationToken ct)
        {
            var result = await auth.RefreshAsync(request, ct);
            return result.Success ? Ok(result.Data) : Unauthorized(new { error = result.Error });
        }

        [HttpPost("logout")]
        [AllowAnonymous]
        public async Task<IActionResult> Logout(RefreshTokenRequest request, CancellationToken ct)
        {
            await auth.LogoutAsync(request, ct);
            return NoContent();
        }

        [HttpGet("me")]
        [Authorize]
        public IActionResult Me() => Ok(new
        {
            id = User.FindFirstValue(ClaimTypes.NameIdentifier),
            name = User.FindFirstValue(ClaimTypes.Name),
            role = User.FindFirstValue(ClaimTypes.Role)
        });
    }
}
