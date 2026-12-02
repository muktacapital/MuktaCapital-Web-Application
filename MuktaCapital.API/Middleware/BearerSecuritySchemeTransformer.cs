using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;

namespace MuktaCapital.API.Middleware
{
    /// <summary>
    /// Author: Raviraj Bhosale Date: 2026-11-15
    /// Configures the Bearer JWT security scheme in the OpenAPI document.
    /// Enables Swagger to recognize JWT Bearer authentication
    /// and display the authorization option in the API documentation.
    /// </summary>
    internal sealed class BearerSecuritySchemeTransformer : IOpenApiDocumentTransformer
    {

        /// <summary>
        /// Transforms the OpenAPI document by adding JWT Bearer security configuration.
        /// Registers the Bearer authentication scheme with HTTP authentication type,
        /// bearer scheme, and JWT token format.
        /// Adds a global security requirement so API endpoints can use
        /// JWT Bearer authentication through Swagger.
        /// </summary>
        /// <param name="document">The OpenAPI document being transformed.</param>
        /// <param name="context">The context containing information about the OpenAPI document transformation.</param>
        /// <param name="cancellationToken">A token used to cancel the transformation operation.</param>
        /// <returns>A completed task representing the OpenAPI document transformation.</returns>

        public Task TransformAsync(OpenApiDocument document, OpenApiDocumentTransformerContext context, CancellationToken cancellationToken)
        {
            document.Components ??= new OpenApiComponents();
            document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
            document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT"
            };

            document.Security ??= new List<OpenApiSecurityRequirement>();
            document.Security.Add(new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference("Bearer", document)] = new List<string>()
            });

            return Task.CompletedTask;
        }
    }
}
