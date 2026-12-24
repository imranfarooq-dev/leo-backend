import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Database } from '@/database.types';
import { Provides } from '@/src/shared/constant';

export const SupabaseClientProvider: Provider = {
  provide: Provides.Supabase,
  useFactory: (configService: ConfigService): SupabaseClient => {
    const supabaseUrl = configService.get<string>('supabase.supabaseUrl');
    const supabaseKey = configService.get<string>('supabase.supabaseKey');

    if (!supabaseKey || !supabaseUrl) {
      console.warn(
        'Supabase credentials are not set; Supabase features are disabled until SUPABASE_URL and SUPABASE_KEY are provided.',
      );
      return createClient<Database>(
        'https://placeholder.supabase.co',
        'placeholder-key',
      );
    }

    return createClient<Database>(supabaseUrl, supabaseKey);
  },
  inject: [ConfigService],
};
