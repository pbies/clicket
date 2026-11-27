const path = require('path');

module.exports = (env, argv) => {
	const isProd = argv.mode === 'production';
	return {
		mode: isProd ? 'production' : 'development',
		entry: './src/js/index.js',
		target: 'web',
		devtool: isProd ? false : 'inline-source-map',
		output: {
			path: path.resolve(__dirname, 'build'),
			filename: 'app.js',
			assetModuleFilename: 'assets/[name][ext]',
			publicPath: './build/',
			clean: true
		},
		module: {
			rules: [
				{
					test: /\.jsx?$/,
					exclude: /node_modules/,
					use: {
						loader: 'babel-loader',
						options: {
							presets: [
								['@babel/preset-env', { targets: { electron: '30' } }],
								['@babel/preset-react', { runtime: 'classic' }]
							]
						}
					}
				},
				{
					test: /\.css$/i,
					use: ['style-loader', 'css-loader']
				},
				{
					test: /\.s[ac]ss$/i,
					use: [
						'style-loader',
						'css-loader',
						{
							loader: 'sass-loader',
							options: { sassOptions: { silenceDeprecations: ['import'] } }
						}
					]
				},
				{
					test: /\.(ttf|otf|woff2?|eot)$/i,
					type: 'asset/resource'
				}
			]
		},
		resolve: {
			extensions: ['.js', '.jsx']
		},
		performance: {
			hints: false
		}
	};
};
