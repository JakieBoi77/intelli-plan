class SafeHtml {
    constructor(text) { this.text = text; }
    toString() { return this.text; }
}

const esc = value => String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const raw = trustedMarkup => new SafeHtml(trustedMarkup);

function toHtml(value) {
    const rendersNothing = value == null || value === false;
    if (rendersNothing) return '';
    if (Array.isArray(value)) return value.map(toHtml).join('');
    if (value instanceof SafeHtml) return value.text;
    return esc(value);
}

function html(strings, ...values) {
    let out = strings[0];
    values.forEach((value, i) => { out += toHtml(value) + strings[i + 1]; });
    return new SafeHtml(out);
}
