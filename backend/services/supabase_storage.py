"""Small server-side adapter for durable incident-photo storage in Supabase."""

import os
from urllib.parse import quote

import requests


class StorageNotConfigured(RuntimeError):
    pass


class SupabaseStorageService:
    def __init__(self):
        self.project_url = os.environ.get('SUPABASE_URL', '').strip().rstrip('/')
        self.service_key = os.environ.get('SUPABASE_SERVICE_ROLE_KEY', '').strip()
        self.bucket = os.environ.get('SUPABASE_STORAGE_BUCKET', '').strip()

    @property
    def configured(self):
        return bool(self.project_url and self.service_key and self.bucket)

    def _object_url(self, key):
        if not self.configured:
            raise StorageNotConfigured('Supabase Storage is not configured')
        return (
            f'{self.project_url}/storage/v1/object/'
            f'{quote(self.bucket, safe="")}/{quote(key, safe="")}'
        )

    def _auth_headers(self):
        """Legacy JWT service_role keys go in both headers; new sb_secret_ keys only in apikey."""
        headers = {'apikey': self.service_key}
        if self.service_key.count('.') == 2:
            headers['Authorization'] = f'Bearer {self.service_key}'
        return headers

    def upload(self, key, content, content_type):
        response = requests.post(
            self._object_url(key),
            headers={
                **self._auth_headers(),
                'Content-Type': content_type or 'application/octet-stream',
                'x-upsert': 'false',
            },
            data=content,
            timeout=25,
        )
        if response.status_code not in (200, 201):
            raise RuntimeError(f'Supabase Storage upload failed ({response.status_code})')

    def download(self, key):
        response = requests.get(
            self._object_url(key),
            headers={
                **self._auth_headers(),
            },
            timeout=20,
        )
        if response.status_code != 200:
            raise RuntimeError(f'Supabase Storage download failed ({response.status_code})')
        return response.content, response.headers.get('Content-Type', 'application/octet-stream')

    def delete(self, key):
        if not self.configured:
            return
        response = requests.delete(
            f'{self.project_url}/storage/v1/object/{quote(self.bucket, safe="")}',
            headers={
                **self._auth_headers(),
                'Content-Type': 'application/json',
            },
            json={'prefixes': [key]},
            timeout=15,
        )
        if response.status_code not in (200, 204):
            raise RuntimeError(f'Supabase Storage delete failed ({response.status_code})')
