"""Password-encrypted local keystore for the trading wallet's private key.

The decrypted secret key only ever exists in process memory, never on disk
and never logged. Losing the password means losing the wallet - there is no
recovery path here by design (a recovery backdoor would be a bigger risk).
"""
from __future__ import annotations

import base64
import getpass
import json
import os
from dataclasses import dataclass

from cryptography.fernet import Fernet, InvalidToken
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from solders.keypair import Keypair

PBKDF2_ITERATIONS = 600_000


class KeystoreError(Exception):
    pass


def _derive_key(password: str, salt: bytes) -> bytes:
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=PBKDF2_ITERATIONS,
    )
    return base64.urlsafe_b64encode(kdf.derive(password.encode("utf-8")))


@dataclass
class KeystoreFile:
    salt_b64: str
    ciphertext_b64: str
    pubkey: str

    def to_json(self) -> dict:
        return {
            "salt": self.salt_b64,
            "ciphertext": self.ciphertext_b64,
            "pubkey": self.pubkey,
            "kdf": "PBKDF2HMAC-SHA256",
            "kdf_iterations": PBKDF2_ITERATIONS,
        }

    @staticmethod
    def from_json(data: dict) -> "KeystoreFile":
        return KeystoreFile(
            salt_b64=data["salt"],
            ciphertext_b64=data["ciphertext"],
            pubkey=data["pubkey"],
        )


def _write_keystore(path: str, keypair: Keypair, password: str) -> None:
    salt = os.urandom(16)
    fernet = Fernet(_derive_key(password, salt))
    ciphertext = fernet.encrypt(bytes(keypair.to_bytes()))
    kf = KeystoreFile(
        salt_b64=base64.b64encode(salt).decode("ascii"),
        ciphertext_b64=ciphertext.decode("ascii"),
        pubkey=str(keypair.pubkey()),
    )
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump(kf.to_json(), f, indent=2)


def generate_new(path: str, password: str) -> str:
    """Generate a brand-new Solana keypair and encrypt it to `path`.
    Returns the public key. Refuses to overwrite an existing keystore."""
    if os.path.exists(path):
        raise KeystoreError(f"{path} already exists - refusing to overwrite an existing keystore")
    keypair = Keypair()
    _write_keystore(path, keypair, password)
    return str(keypair.pubkey())


def import_existing(path: str, password: str, secret_key_bytes: bytes) -> str:
    """Encrypt an existing 64-byte Solana secret key (e.g. exported from a
    CLI wallet) into a new keystore file. Refuses to overwrite."""
    if os.path.exists(path):
        raise KeystoreError(f"{path} already exists - refusing to overwrite an existing keystore")
    keypair = Keypair.from_bytes(secret_key_bytes)
    _write_keystore(path, keypair, password)
    return str(keypair.pubkey())


def load(path: str, password: str) -> Keypair:
    if not os.path.exists(path):
        raise KeystoreError(f"No keystore found at {path}. Run `keystore init` first.")
    with open(path) as f:
        kf = KeystoreFile.from_json(json.load(f))
    salt = base64.b64decode(kf.salt_b64)
    fernet = Fernet(_derive_key(password, salt))
    try:
        secret_bytes = fernet.decrypt(kf.ciphertext_b64.encode("ascii"))
    except InvalidToken:
        raise KeystoreError("Wrong password, or keystore file is corrupted.")
    keypair = Keypair.from_bytes(secret_bytes)
    if str(keypair.pubkey()) != kf.pubkey:
        raise KeystoreError("Decrypted key does not match the stored public key - keystore may be corrupted.")
    return keypair


def prompt_password(confirm: bool = False) -> str:
    password = getpass.getpass("Keystore password: ")
    if confirm:
        again = getpass.getpass("Confirm password: ")
        if password != again:
            raise KeystoreError("Passwords did not match.")
    if len(password) < 12:
        raise KeystoreError("Use a password of at least 12 characters - this protects real funds.")
    return password
