var FieldMatcher = (function() {
    var DEFAULT_SEMANTIC_LIBRARY = {
        '姓名': ['名字', '名称', 'name', 'username', '用户姓名', '真实姓名', 'full name', 'first name', 'last name'],
        'name': ['名字', '名称', '姓名', 'username', '用户姓名', '真实姓名', 'full name', 'first name', 'last name'],
        '手机号': ['电话', '手机', 'phone', 'tel', 'mobile', '联系电话', '移动电话', '电话号码', 'phone number', 'telephone'],
        'phone': ['电话', '手机', '手机号', 'tel', 'mobile', '联系电话', '移动电话', '电话号码', 'phone number', 'telephone'],
        '邮箱': ['电子邮件', '邮件', 'email', 'e-mail', 'mail', '电子邮箱', 'email address'],
        'email': ['电子邮件', '邮件', '邮箱', 'e-mail', 'mail', '电子邮箱', 'email address'],
        '身份证号': ['身份证', 'idcard', 'id_card', '证件号', '证件号码', '身份证号码', 'ID', 'id number', 'identity'],
        'idcard': ['身份证', '身份证号', 'id_card', '证件号', '证件号码', '身份证号码', 'ID', 'id number', 'identity'],
        '地址': ['住址', 'address', '详细地址', '通讯地址', '联系地址', 'home address', 'street'],
        'address': ['住址', '地址', '详细地址', '通讯地址', '联系地址', 'home address', 'street'],
        '城市': ['市', 'city', '所在城市', '地区'],
        'city': ['市', '城市', '所在城市', '地区'],
        '省份': ['省', 'province', '所在省份', '省份'],
        'province': ['省', '省份', '所在省份'],
        '日期': ['时间', 'date', '日期时间', '出生日期', '生日', 'birthday', 'date of birth'],
        'date': ['时间', '日期', '日期时间', '出生日期', '生日', 'birthday', 'date of birth'],
        '金额': ['费用', 'amount', 'money', '总价', '总额', 'sum', 'total', 'price', 'cost', 'fee'],
        'amount': ['费用', '金额', 'money', '总价', '总额', 'sum', 'total', 'price', 'cost', 'fee'],
        '公司': ['企业', 'company', '单位', 'organization', '组织', '公司名称', 'company name', 'employer'],
        'company': ['企业', '公司', '单位', 'organization', '组织', '公司名称', 'company name', 'employer'],
        '职位': ['职务', 'job', 'title', 'position', '岗位', '职称', 'job title', 'occupation'],
        'position': ['职务', '职位', 'job', 'title', '岗位', '职称', 'job title', 'occupation'],
        '性别': ['gender', 'sex', 'male', 'female'],
        'gender': ['性别', 'sex', 'male', 'female'],
        '年龄': ['age', '年纪', 'age number'],
        'age': ['年龄', '年纪', 'age number'],
        '邮编': ['邮政编码', 'zip', 'postal', 'postcode', 'zipcode', 'zip code', 'postal code'],
        'zip': ['邮政编码', '邮编', 'postal', 'postcode', 'zipcode', 'zip code', 'postal code'],
        '银行卡号': ['bank_card', 'bankcard', '卡号', '银行账号', '账号', 'bank account', 'card number'],
        'bank card': ['银行卡号', 'bankcard', '卡号', '银行账号', '账号', 'bank account', 'card number'],
        '银行名称': ['开户行', 'bank_name', 'bank', 'bank name', 'opening bank'],
        'bank name': ['银行名称', '开户行', 'bank_name', 'bank', 'opening bank'],
        '原因': ['事由', 'reason', '申请原因', '说明', 'purpose', 'cause'],
        'reason': ['原因', '事由', '申请原因', '说明', 'purpose', 'cause'],
        '备注': ['说明', 'remark', 'note', '备注信息', 'comment', 'description', 'memo'],
        'remark': ['备注', '说明', 'note', '备注信息', 'comment', 'description', 'memo'],
        '工号': ['员工编号', 'employee_id', 'emp_no', '编号', 'employee number', 'staff id'],
        'employee id': ['工号', '员工编号', 'emp_no', '编号', 'employee number', 'staff id'],
        '部门': ['department', 'dept', '所在部门', 'division', 'team'],
        'department': ['部门', 'dept', '所在部门', 'division', 'team'],
        '学历': ['education', '受教育程度', '文化程度', 'degree', 'qualification'],
        'education': ['学历', '受教育程度', '文化程度', 'degree', 'qualification'],
        '毕业院校': ['学校', 'university', 'college', '毕业学校', 'school', 'graduated from', 'alma mater'],
        'university': ['毕业院校', '学校', 'college', '毕业学校', 'school', 'graduated from', 'alma mater'],
        '专业': ['major', '所学专业', '专业名称', 'specialty', 'field of study'],
        'major': ['专业', '所学专业', '专业名称', 'specialty', 'field of study'],
        '工作经验': ['工作经历', 'experience', '工作年限', 'work experience', 'years of experience'],
        'experience': ['工作经验', '工作经历', '工作年限', 'work experience', 'years of experience'],
        '婚姻状况': ['婚否', 'marital', 'marital_status', 'marital status', 'marriage'],
        'marital status': ['婚姻状况', '婚否', 'marital', 'marital_status', 'marriage'],
        '民族': ['种族', 'nation', 'ethnicity', 'ethnic group', 'nationality'],
        'ethnicity': ['民族', '种族', 'nation', 'ethnic group', 'nationality'],
        '政治面貌': ['party', 'political_status', 'political status', 'political affiliation'],
        'political status': ['政治面貌', 'party', 'political_status', 'political affiliation'],
        '紧急联系人': ['emergency_contact', '联系人', '紧急联系', 'emergency contact', 'emergency person'],
        'emergency contact': ['紧急联系人', '联系人', '紧急联系', 'emergency_contact', 'emergency person'],
        '与本人关系': ['relation', 'relationship', '关系', 'relationship to applicant'],
        'relationship': ['与本人关系', 'relation', '关系', 'relationship to applicant']
    };

    function FieldMatcher() {
        this.semanticLibrary = this._loadSavedLibrary();
    }

    FieldMatcher.prototype._loadSavedLibrary = function() {
        var library = {};
        var keys = Object.keys(DEFAULT_SEMANTIC_LIBRARY);
        for (var i = 0; i < keys.length; i++) {
            library[keys[i]] = DEFAULT_SEMANTIC_LIBRARY[keys[i]].slice(0);
        }

        try {
            var saved = localStorage.getItem('semanticLibrary');
            if (saved) {
                var parsed = JSON.parse(saved);
                var savedKeys = Object.keys(parsed);
                for (var j = 0; j < savedKeys.length; j++) {
                    library[savedKeys[j]] = parsed[savedKeys[j]];
                }
            }
        } catch (error) {
            // ignore
        }

        return library;
    };

    FieldMatcher.prototype.addSemanticRule = function(field, synonyms) {
        if (!this.semanticLibrary[field]) {
            this.semanticLibrary[field] = [];
        }
        var existing = this.semanticLibrary[field];
        for (var i = 0; i < synonyms.length; i++) {
            if (existing.indexOf(synonyms[i]) === -1) {
                existing.push(synonyms[i]);
            }
        }
        this.saveSemanticLibrary();
    };

    FieldMatcher.prototype.removeSemanticRule = function(field) {
        delete this.semanticLibrary[field];
        this.saveSemanticLibrary();
    };

    FieldMatcher.prototype.saveSemanticLibrary = function() {
        try {
            localStorage.setItem('semanticLibrary', JSON.stringify(this.semanticLibrary));
        } catch (error) {
            // ignore
        }
    };

    FieldMatcher.prototype.matchFields = function(extractedFields, formFields) {
        var matches = [];

        for (var i = 0; i < extractedFields.length; i++) {
            var match = this.findBestMatch(extractedFields[i], formFields, matches);
            if (match) {
                matches.push(match);
            }
        }

        return matches;
    };

    FieldMatcher.prototype.findBestMatch = function(extracted, formFields, existingMatches) {
        var bestMatch = null;
        var bestScore = 0;

        var usedTargets = [];
        for (var m = 0; m < existingMatches.length; m++) {
            usedTargets.push(existingMatches[m].targetLabel);
        }

        for (var i = 0; i < formFields.length; i++) {
            var formField = formFields[i];
            if (usedTargets.indexOf(formField.label) !== -1) continue;

            var score = this.calculateMatchScore(extracted, formField);

            if (score > bestScore && score > 0.5) {
                bestScore = score;
                bestMatch = {
                    extractedField: extracted,
                    targetField: formField,
                    matchScore: score,
                    targetLabel: formField.label,
                    targetElement: formField.element
                };
            }
        }

        return bestMatch;
    };

    FieldMatcher.prototype.calculateMatchScore = function(extracted, formField) {
        var extractedLabel = (extracted.label || extracted.field || '').toLowerCase().trim();
        var formLabel = (formField.label || '').toLowerCase().trim();
        var formPlaceholder = (formField.placeholder || '').toLowerCase().trim();
        var formId = (formField.id || '').toLowerCase().trim();
        var formName = (formField.name || '').toLowerCase().trim();

        var maxScore = 0;

        if (this.exactMatch(extractedLabel, formLabel)) {
            return 1.0;
        }

        if (this.partialMatch(extractedLabel, formLabel)) {
            maxScore = Math.max(maxScore, 0.85);
        }

        if (this.partialMatch(extractedLabel, formPlaceholder)) {
            maxScore = Math.max(maxScore, 0.8);
        }

        if (this.partialMatch(extractedLabel, formId)) {
            maxScore = Math.max(maxScore, 0.75);
        }

        if (this.semanticMatch(extractedLabel, formLabel)) {
            maxScore = Math.max(maxScore, 0.9);
        }

        if (this.semanticMatch(extractedLabel, formPlaceholder)) {
            maxScore = Math.max(maxScore, 0.85);
        }

        if (this.suggestionMatch(extracted, formField) > 0) {
            maxScore = Math.max(maxScore, this.suggestionMatch(extracted, formField));
        }

        if (formField.suggestions && formField.suggestions.length > 0) {
            var suggestionMatch = this.checkSuggestions(extracted, formField.suggestions);
            if (suggestionMatch > 0) {
                maxScore = Math.max(maxScore, suggestionMatch);
            }
        }

        return maxScore;
    };

    FieldMatcher.prototype.exactMatch = function(str1, str2) {
        return str1 === str2;
    };

    FieldMatcher.prototype.partialMatch = function(str1, str2) {
        if (!str1 || !str2) return false;
        return str1.indexOf(str2) !== -1 || str2.indexOf(str1) !== -1;
    };

    FieldMatcher.prototype.semanticMatch = function(str1, str2) {
        var norm1 = this.normalizeText(str1);
        var norm2 = this.normalizeText(str2);

        var keys = Object.keys(this.semanticLibrary);
        for (var i = 0; i < keys.length; i++) {
            var key = keys[i];
            var synonyms = this.semanticLibrary[key];
            var keyNorm = this.normalizeText(key);

            var normStr1 = this.normalizeText(str1);
            var normStr2 = this.normalizeText(str2);

            var inKey1 = normStr1.indexOf(keyNorm) !== -1;
            var inKey2 = normStr2.indexOf(keyNorm) !== -1;

            if (inKey1 && inKey2) {
                return true;
            }

            var synonymHit1 = false;
            var synonymHit2 = false;
            for (var j = 0; j < synonyms.length; j++) {
                var synNorm = this.normalizeText(synonyms[j]);
                if (normStr1.indexOf(synNorm) !== -1) synonymHit1 = true;
                if (normStr2.indexOf(synNorm) !== -1) synonymHit2 = true;
            }

            if (inKey1 && synonymHit2) return true;
            if (inKey2 && synonymHit1) return true;
            if (synonymHit1 && synonymHit2) return true;
        }

        return this.calculateSimilarity(norm1, norm2) > 0.85;
    };

    FieldMatcher.prototype.suggestionMatch = function(extracted, formField) {
        if (!extracted.suggestions || !formField.suggestions) {
            return 0;
        }

        var common = extracted.suggestions.filter(function(s) {
            return formField.suggestions.indexOf(s) !== -1;
        });
        if (common.length > 0) {
            return 0.5 + (common.length / Math.max(extracted.suggestions.length, formField.suggestions.length)) * 0.4;
        }

        return 0;
    };

    FieldMatcher.prototype.checkSuggestions = function(extracted, suggestions) {
        if (!extracted.label && !extracted.field) return 0;

        var label = (extracted.label || extracted.field || '').toLowerCase();

        for (var i = 0; i < suggestions.length; i++) {
            var sugLower = suggestions[i].toLowerCase();
            if (label === sugLower) return 1.0;
            if (label.indexOf(sugLower) !== -1 || sugLower.indexOf(label) !== -1) return 0.8;
            if (this.calculateSimilarity(label, sugLower) > 0.85) return 0.75;
        }

        return 0;
    };

    FieldMatcher.prototype.normalizeText = function(text) {
        if (!text) return '';
        return text
            .toLowerCase()
            .replace(/[_\-]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    };

    FieldMatcher.prototype.calculateSimilarity = function(str1, str2) {
        if (!str1 || !str2) return 0;

        var s1 = str1.toLowerCase();
        var s2 = str2.toLowerCase();

        if (s1 === s2) return 1.0;

        var len1 = s1.length;
        var len2 = s2.length;
        var maxLen = Math.max(len1, len2);

        if (maxLen === 0) return 1.0;

        var matrix = [];
        for (var i = 0; i <= len1; i++) {
            matrix[i] = [i];
        }
        for (var j = 0; j <= len2; j++) {
            matrix[0][j] = j;
        }

        for (var ii = 1; ii <= len1; ii++) {
            for (var jj = 1; jj <= len2; jj++) {
                var cost = s1[ii - 1] === s2[jj - 1] ? 0 : 1;
                matrix[ii][jj] = Math.min(
                    matrix[ii - 1][jj] + 1,
                    matrix[ii][jj - 1] + 1,
                    matrix[ii - 1][jj - 1] + cost
                );
            }
        }

        var distance = matrix[len1][len2];
        return 1 - distance / maxLen;
    };

    FieldMatcher.prototype.getMatchConfidence = function(score) {
        if (score >= 0.9) return 'high';
        if (score >= 0.7) return 'medium';
        return 'low';
    };

    FieldMatcher.prototype.formatValue = function(value, fieldType) {
        if (!value) return value;

        switch (fieldType) {
            case 'date':
                return this.formatDate(value);
            case 'amount':
                return this.formatAmount(value);
            case 'phone':
                return this.formatPhone(value);
            case 'email':
                return this.formatEmail(value);
            default:
                return value.trim();
        }
    };

    FieldMatcher.prototype.formatDate = function(value) {
        var patterns = [
            /(\d{4})[年\-\/](\d{1,2})[月\-\/](\d{1,2})[日]?/,
            /(\d{1,2})[月\-\/](\d{1,2})[日]?[,\-\/](\d{4})/,
            /(\d{4})(\d{2})(\d{2})/
        ];

        for (var p = 0; p < patterns.length; p++) {
            var match = value.match(patterns[p]);
            if (match) {
                var year, month, day;

                if (p === 0) {
                    year = match[1];
                    month = match[2];
                    day = match[3];
                } else if (p === 1) {
                    if (match[3] && match[3].length === 4) {
                        month = match[1];
                        day = match[2];
                        year = match[3];
                    }
                } else {
                    year = match[1];
                    month = match[2];
                    day = match[3];
                }

                if (month.length === 1) month = '0' + month;
                if (day.length === 1) day = '0' + day;

                return year + '-' + month + '-' + day;
            }
        }

        return value;
    };

    FieldMatcher.prototype.formatAmount = function(value) {
        var num = parseFloat(value.replace(/[^\d.]/g, ''));
        if (isNaN(num)) return value;
        return num.toFixed(2);
    };

    FieldMatcher.prototype.formatPhone = function(value) {
        return value.replace(/[^\d\+\-\s]/g, '');
    };

    FieldMatcher.prototype.formatEmail = function(value) {
        return value.toLowerCase().trim();
    };

    return FieldMatcher;
})();

window.fieldMatcher = new FieldMatcher();
