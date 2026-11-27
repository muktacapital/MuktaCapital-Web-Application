using MuktaCapital.API.Middleware;
using MuktaCapital.Application;
using MuktaCapital.Brokers;
using MuktaCapital.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddApplication()
       .AddInfrastructure(builder.Configuration).AddBrokers();
// Add services to the container.

builder.Services.AddControllers();
builder.Services.AddJwtAuthentication(builder.Configuration);
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();
app.UseGlobalExceptionHandling();     

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
