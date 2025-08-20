// Demo stub for Supabase client to allow the app to run without real auth or DB

type QueryResult<T = any> = Promise<{ data: T | null; error: any } & { count?: number | null }>;

class StubQuery<T = any> {
	select(): QueryResult<T[]> { return Promise.resolve({ data: [], error: null, count: 0 }); }
	insert(): QueryResult { return Promise.resolve({ data: null, error: null }); }
	update(): QueryResult { return Promise.resolve({ data: null, error: null }); }
	delete(): QueryResult { return Promise.resolve({ data: null, error: null }); }
	order(): this { return this; }
	eq(): this { return this; }
	in(): this { return this; }
	head(): this { return this; }
	limit(): this { return this; }
}

export const supabase = {
	auth: {
		getUser: async () => ({ data: { user: null }, error: null }),
		getSession: async () => ({ data: { session: null }, error: null }),
		signInWithPassword: async () => ({ data: null, error: null }),
		signInWithOAuth: async () => ({ data: null, error: null }),
		signUp: async () => ({ data: null, error: null }),
		resetPasswordForEmail: async () => ({ data: null, error: null }),
	},
	from: <T = any>(_table: string) => new StubQuery<T>(),
	storage: {
		from: (_bucket: string) => ({
			createSignedUrl: async (_path: string, _expiresIn: number) => ({ data: { signedUrl: 'https://example.com/demo.pdf' }, error: null }),
			remove: async (_paths: string[]) => ({ data: null, error: null }),
		}),
	},
} as any;