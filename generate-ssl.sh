#!/bin/bash
# Generate self-signed SSL certificates for nginx
# These are temporary - replace with real certificates from Let's Encrypt

set -e

SSL_DIR="ssl"
CERT_FILE="$SSL_DIR/cert.pem"
KEY_FILE="$SSL_DIR/key.pem"

echo "Generating self-signed SSL certificates..."

# Create ssl directory if it doesn't exist
mkdir -p "$SSL_DIR"

# Generate private key
openssl genrsa -out "$KEY_FILE" 2048

# Generate certificate
openssl req -new -x509 -key "$KEY_FILE" -out "$CERT_FILE" -days 365 \
    -subj "/C=US/ST=State/L=City/O=Organization/CN=staging.aaryacloud.com"

echo "✅ SSL certificates generated:"
echo "   Key: $KEY_FILE"
echo "   Cert: $CERT_FILE"
echo ""
echo "⚠️  These are self-signed certificates for testing."
echo "    For production, use Let's Encrypt or other CA."
