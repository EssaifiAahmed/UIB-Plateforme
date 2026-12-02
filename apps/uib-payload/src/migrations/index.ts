import * as migration_20260513_145810_init_new_schema from './20260513_145810_init_new_schema';

export const migrations = [
  {
    up: migration_20260513_145810_init_new_schema.up,
    down: migration_20260513_145810_init_new_schema.down,
    name: '20260513_145810_init_new_schema'
  },
];
