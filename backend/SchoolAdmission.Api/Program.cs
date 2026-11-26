using Microsoft.EntityFrameworkCore;
using Npgsql;
using SchoolAdmission.Api.Data;
using SchoolAdmission.Api.Services;

var builder = WebApplication.CreateBuilder(args);

var frontendOrigins = builder.Configuration["FRONTEND_ORIGINS"]?
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
    ?? ["http://localhost:5173"];

// Register controllers
builder.Services.AddControllers();
var frontendOrigin = builder.Configuration["FRONTEND_ORIGIN"]
    ?? "http://localhost:5173";

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins(frontendOrigin)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});
builder.Services.AddHostedService<HoldExpirationService>();

// Neon supplies URL-form connection strings. Use the pooled URL for API
// traffic and the direct URL for applying EF Core migrations.
var configuredConnectionString = builder.Configuration
    .GetConnectionString("DefaultConnection");
var runtimeConnectionString = ToNpgsqlConnectionString(
    builder.Configuration["DATABASE_URL"]
        ?? configuredConnectionString
        ?? throw new InvalidOperationException(
            "Database connection string is missing."
        )
);
var migrationConnectionString = ToNpgsqlConnectionString(
    builder.Configuration["DATABASE_URL_UNPOOLED"]
        ?? builder.Configuration["DATABASE_URL"]
        ?? configuredConnectionString
        ?? throw new InvalidOperationException(
            "Database connection string is missing."
        )
);

// Register Entity Framework Core with PostgreSQL
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(runtimeConnectionString)
);

// Register OpenAPI
builder.Services.AddOpenApi();

var app = builder.Build();
using (var scope = app.Services.CreateScope())
{
    var migrationOptions = new DbContextOptionsBuilder<ApplicationDbContext>()
        .UseNpgsql(migrationConnectionString)
        .Options;
    using var db = new ApplicationDbContext(migrationOptions);

    db.Database.Migrate();
}

// Configure HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapControllers();
app.UseCors("FrontendPolicy");

app.Run();

static string ToNpgsqlConnectionString(string connectionString)
{
    if (!Uri.TryCreate(connectionString, UriKind.Absolute, out var uri) ||
        (uri.Scheme != "postgres" && uri.Scheme != "postgresql"))
    {
        return connectionString;
    }

    var credentials = uri.UserInfo.Split(':', 2);
    var builder = new NpgsqlConnectionStringBuilder
    {
        Host = uri.Host,
        Port = uri.IsDefaultPort ? 5432 : uri.Port,
        Database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/')),
        Username = Uri.UnescapeDataString(credentials[0]),
        Password = credentials.Length > 1
            ? Uri.UnescapeDataString(credentials[1])
            : string.Empty,
        SslMode = Npgsql.SslMode.Require
    };

    foreach (var item in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
    {
        var pair = item.Split('=', 2);
        if (pair.Length == 2 && pair[0].Equals("sslmode", StringComparison.OrdinalIgnoreCase))
        {
            builder.SslMode = Enum.Parse<Npgsql.SslMode>(
                Uri.UnescapeDataString(pair[1]),
                ignoreCase: true
            );
        }
    }

    return builder.ConnectionString;
}
