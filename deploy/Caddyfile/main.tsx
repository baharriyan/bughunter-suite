{$FRONTEND_DOMAIN} {
    reverse_proxy frontend:80
    encode gzip
    header {
        Strict-Transport-Security "max-age=31536000;"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
    }
}

{$API_DOMAIN} {
    reverse_proxy api:8080
    encode gzip
}
