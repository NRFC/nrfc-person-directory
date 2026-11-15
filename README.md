# wp-plugin-template
tempate for wordpress plugins, includes playwright for tests

## Local development

Docker Compose mounts the plugin entry file, `src/`, and `assets/` into WordPress.
After changing these mounts, run `docker compose up -d --no-deps wordpress` to
recreate the WordPress container. Reload the editor and search for
**People (Person Directory)** in the block inserter; plugin reactivation is not needed.
