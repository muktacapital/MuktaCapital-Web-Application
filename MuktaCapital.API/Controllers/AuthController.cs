using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MuktaCapital.Application.Interfaces;
using System.Security.Claims;
using MuktaCapital.Application.DTOs.AuthDtos;

namespace MuktaCapital.API.Controllers
{
    /// <summary>
    ///  Author: Raviraj Bhosale Date: 2026-11-15
    /// Handles user authentication-related HTTP requests,
    /// including registration, login, token refresh, logout,
    /// and retrieving the currently authenticated user's information.
    /// </summary>
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController(IAuthService auth) : ControllerBase
    {
        #region POST: api/Auth/register
        /// <summary>
        /// Registers a new user account using the provided registration details.
        /// Returns the authentication tokens and user information
        /// when registration is successful.
        /// </summary>
        /// <param name="request">The registration request containing user details.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>
        /// HTTP 200 OK with authentication data if successful;
        /// otherwise, HTTP 400 Bad Request with an error message.
        /// </returns>
        [HttpPost("register")]
        [AllowAnonymous]
        public async Task<IActionResult> Register(RegisterRequest request, CancellationToken ct)
        {
            var result = await auth.RegisterAsync(request, ct);
            return result.Success ? Ok(result.Data) : BadRequest(new { error = result.Error });
        }
        #endregion

        #region POST: api/Auth/login
        /// <summary>
        /// Authenticates an existing user using email and password.
        /// Returns access and refresh tokens along with user information
        /// when the credentials are valid.
        /// </summary>
        /// <param name="request">The login request containing email and password.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>
        /// HTTP 200 OK with authentication data if successful;
        /// otherwise, HTTP 401 Unauthorized with an error message.
        /// </returns>
        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<IActionResult> Login(LoginRequest request, CancellationToken ct)
        {
            var result = await auth.LoginAsync(request, ct);
            return result.Success ? Ok(result.Data) : Unauthorized(new { error = result.Error });
        }

        #endregion

        #region POST: api/Auth/refresh
        /// <summary>
        /// Validates the provided refresh token and generates
        /// a new access token and refresh token.
        /// </summary>
        /// <param name="request">The request containing the refresh token.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>
        /// HTTP 200 OK with updated authentication data if successful;
        /// otherwise, HTTP 401 Unauthorized with an error message.
        /// </returns>
        [HttpPost("refresh")]
        [AllowAnonymous]
        public async Task<IActionResult> Refresh(RefreshTokenRequest request, CancellationToken ct)
        {
            var result = await auth.RefreshAsync(request, ct);
            return result.Success ? Ok(result.Data) : Unauthorized(new { error = result.Error });
        }

        #endregion

        #region POST: api/Auth/logout
        /// <summary>
        /// Logs out the user by revoking the provided refresh token.
        /// Prevents further use of the revoked refresh token.
        /// </summary>
        /// <param name="request">The request containing the refresh token.</param>
        /// <param name="ct">Cancellation token for the asynchronous operation.</param>
        /// <returns>HTTP 204 No Content indicating the logout operation is completed.</returns>
        [HttpPost("logout")]
        [AllowAnonymous]
        public async Task<IActionResult> Logout(RefreshTokenRequest request, CancellationToken ct)
        {
            await auth.LogoutAsync(request, ct);
            return NoContent();
        }
        #endregion

        #region POST: api/Auth/me
        /// <summary>
        /// Retrieves the currently authenticated user's information
        /// from the claims available in the JWT access token.
        /// Returns the user's ID, name, and assigned role.
        /// Requires authentication.
        /// </summary>
        /// <returns>
        /// HTTP 200 OK containing the authenticated user's information.
        /// </returns>
        [HttpGet("me")]
        [Authorize]
        public IActionResult Me() => Ok(new
        {
            id = User.FindFirstValue(ClaimTypes.NameIdentifier),
            name = User.FindFirstValue(ClaimTypes.Name),
            role = User.FindFirstValue(ClaimTypes.Role)
        });

        #endregion


    }
}
