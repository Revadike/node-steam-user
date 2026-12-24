const SteamUserUtility = require('./04-utility.js');

class SteamUserFileStorage extends SteamUserUtility {
	/**
	 * @param {string} filename
	 * @param {Buffer|*} content
	 * @return {Promise}
	 * @protected
	 */
	async _saveFile(filename, content) {
		try {
			if (this.storage) {
				await this.storage.saveFile(filename, content);
			}
		} catch (ex) {
			this.emit('debug', `Error saving file ${filename}: ${ex.message}`);
		}
	}

	/**
	 * @param {Object} files - Keys are filenames, values are Buffer objects containing the file contents
	 * @return {Promise}
	 * @protected
	 */
	async _saveFiles(files) {
		if (!this.storage) {
			throw new Error('Storage system disabled');
		}

		// Save each file independently so one failed write can't prevent the rest of the batch from being saved
		let errors = [];
		await Promise.all(Object.keys(files).map(async (filename) => {
			try {
				await this.storage.saveFile(filename, files[filename]);
			} catch (ex) {
				errors.push(ex);
			}
		}));

		if (errors.length > 0) {
			throw errors[0];
		}

		return [];
	}

	/**
	 * @param {string} filename
	 * @returns {Promise<Buffer|null>}
	 * @protected
	 */
	async _readFile(filename) {
		let content = null;

		try {
			if (this.storage) {
				content = await this.storage.readFile(filename);
			}
		} catch (ex) {
			// Missing files are expected (e.g. no machine auth token or depot key cached yet)
			if (ex.code != 'ENOENT') {
				this.emit('debug', `Error reading file ${filename}: ${ex.message}`);
			}
		}

		return content;
	}

	/**
	 * @param {string[]} filenames
	 * @returns {Promise<{filename: string, error?: Error, contents?: Buffer}[]>}
	 * @protected
	 */
	async _readFiles(filenames) {
		if (!this.storage) {
			return filenames.map(filename => ({ filename, error: new Error('Storage system disabled') }));
		}

		// No need for a try/catch because readFiles can't reject
		return await this.storage.readFiles(filenames);
	}
}

module.exports = SteamUserFileStorage;
