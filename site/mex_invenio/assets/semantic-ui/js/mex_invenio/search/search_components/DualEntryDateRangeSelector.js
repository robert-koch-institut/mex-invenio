// requires: edges
// requires: edges.util
// requires: es
//import {Renderer} from "../../core";
//import {getParam, htmlID, idSelector, objClosure, styleClasses, on} from "../../utils";
import i18n from "./../../i18n"

mex.components.MultiDateRangeEntry = class extends edges.Component {
    constructor(params) {
        super(params);

        ///////////////////////////////////////////////
        // fields that can be passed in, and their defaults

        // free text to prefix entry boxes with
        // this.display = getParam(params, "display", false);

        // list of field objects, which provide the field itself, and the display name.  e.g.
        // [{field : "monitor.rioxxterms:publication_date", display: "Publication Date"}]
        this.fields = edges.util.getParam(params, "fields", []);

        // map from field name (as in this.field[n].field) to a function which will provide
        // the earliest allowed date for that field.  e.g.
        // {"monitor.rioxxterms:publication_date" : earliestDate}
        this.earliest = edges.util.getParam(params, "earliest", {});

        // map from field name (as in this.field[n].field) to a function which will provide
        // the latest allowed date for that field.  e.g.
        // {"monitor.rioxxterms:publication_date" : latestDate}
        this.latest = edges.util.getParam(params, "latest", {});

        this.autoLookupRange = edges.util.getParam(params, "autoLookupRange", false);

        // category for this component, defaults to "selector"
        this.category = edges.util.getParam(params, "category", "selector");

        // default earliest date to use in all cases (defaults to start of the unix epoch)
        this.defaultEarliest = edges.util.getParam(params, "defaultEarliest", new Date(0));

        // default latest date to use in all cases (defaults to now)
        this.defaultLatest = edges.util.getParam(params, "defaultLatest", new Date());

        // use this to force a latest date, even if the auto lookup on the range is set
        this.forceLatest = edges.util.getParam(params, "forceLatest", false);

        ///////////////////////////////////////////////
        // fields used to track internal state

        this.currentField = false;
        this.fromDate = false;
        this.toDate = false;

        this.touched = false;
        this.dateOptions = {};
    }

    init(edge) {
        super.init(edge);

        // set the initial field
        this.currentField = this.fields[0].field;

        // track the last field, for query building purposes
        this.lastField = false;

        // if required, load the dates once at init
        if (!this.autoLookupRange) {
            this.loadDates();
        } else {
            if (edge.secondaryQueries === false) {
                edge.secondaryQueries = {};
            }
            edge.secondaryQueries["multidaterange_" + this.id] = this.getSecondaryQueryFunction();
        }
    }

    synchronise() {
        this.currentField = false;
        this.fromDate = false;
        this.toDate = false;

        if (this.autoLookupRange) {
            for (var i = 0; i < this.fields.length; i++) {
                var field = this.fields[i].field;
                var agg = this.edge.secondaryResults["multidaterange_" + this.id].aggregation(field);

                var min = this.defaultEarliest;
                var max = this.defaultLatest;

                let possibleMax = null;
                for (let j = 0; j < agg.buckets.length; j++) {
                    let bucket = agg.buckets[j];
                    if (j === 0) {
                        min = new Date(bucket.key);
                    }
                    possibleMax = new Date(bucket.key);
                }

                if (possibleMax !== null) {
                    max = possibleMax;
                }

                this.dateOptions[field] = {
                    earliest: min,
                    latest: max
                }
            }
        }

        for (var i = 0; i < this.fields.length; i++) {
            var field = this.fields[i].field;
            var filters = this.edge.currentQuery.listMust(new es.RangeFilter({field: field}));
            if (filters.length > 0) {
                this.currentField = field;
                var filter = filters[0];
                this.fromDate = filter.gte;
                this.toDate = filter.lte;
                if (!this.toDate) { // check both possibilities
                    this.toDate = filter.lt;
                }
            }
        }

        if (!this.currentField && this.fields.length > 0) {
            this.currentField = this.fields[0].field;
        }
    }

    //////////////////////////////////////////////
    // functions that can be used to trigger state change

    currentEarliest() {
        if (!this.currentField) {
            return false;
        }
        if (this.dateOptions[this.currentField]) {
            return this.dateOptions[this.currentField].earliest;
        }
    }

    currentLatest() {
        if (!this.currentField) {
            return false;
        }
        if (this.dateOptions[this.currentField]) {
            return this.dateOptions[this.currentField].latest;
        }
    }

    changeField(newField) {
        this.lastField = this.currentField;
        if (newField !== this.currentField) {
            this.touched = true;
            this.currentField = newField;
        }
    }

    setFrom(from) {
        if (from !== this.fromDate) {
            this.touched = true;
            this.fromDate = from;
        }
    }

    setTo(to) {
        if (to !== this.toDate) {
            this.touched = true;
            this.toDate = to;
        }
    }

    triggerSearch() {
        if (this.touched) {
            this.touched = false;
            var nq = this.edge.cloneQuery();

            // remove any old filters managed by this component
            var removeCount = 0;
            for (var i = 0; i < this.fields.length; i++) {
                var fieldName = this.fields[i].field;
                removeCount += nq.removeMust(new es.RangeFilter({field: fieldName}));
            }

            // in order to avoid unnecessary searching, check the state of the data and determine
            // if we need to.
            // - we need to add a new filter to the query if there is a current field and one/both of from and to dates
            // - we need to do a search if we removed filters before, or are about to add one
            var addFilter = this.currentField && (this.toDate || this.fromDate);
            var doSearch = removeCount > 0 || addFilter;

            // if we're not going to do a search, return
            if (!doSearch) {
                return false;
            }

            // if there's a filter to be added, do that here
            if (addFilter) {
                var range = {field: this.currentField};
                if (this.toDate) {
                    range["lte"] = this.formatDateForQuery(this.toDate);
                }
                if (this.fromDate) {
                    range["gte"] = this.formatDateForQuery(this.fromDate);
                }
                nq.addMust(new es.RangeFilter(range));
            }

            // push the new query and trigger the search
            this.edge.pushQuery(nq);
            this.edge.cycle();

            return true;
        }
        return false;
    }

    formatDateForQuery(date) {
        let zeroPadder = edges.util.numFormat({zeroPadding: 2})
        return date.getUTCFullYear() + "-" + zeroPadder(date.getUTCMonth() + 1) + "-" + zeroPadder(date.getUTCDate())
    }

    loadDates() {
        for (var i = 0; i < this.fields.length; i++) {
            var field = this.fields[i].field;

            // start with the default earliest and latest
            var early = this.defaultEarliest;
            var late = this.defaultLatest;

            // if specific functions are provided for getting the dates, run them
            var earlyFn = this.earliest[field];
            var lateFn = this.latest[field];
            if (earlyFn) {
                early = earlyFn();
            }
            if (lateFn) {
                late = lateFn();
            }

            this.dateOptions[field] = {
                earliest: early,
                latest: late
            }
        }
    };

    getSecondaryQueryFunction() {
        var that = this;
        return function(edge) {
            // clone the current query, which will be the basis for the averages query
            var query = edge.cloneQuery();

            // remove any range constraints
            for (var i = 0; i < that.fields.length; i++) {
                var field = that.fields[i];
                query.removeMust(new es.RangeFilter({field: field.field}));
            }

            // remove any existing aggregations, we don't need them
            query.clearAggregations();

            // add the new aggregation(s) which will actually get the data
            for (var i = 0; i < that.fields.length; i++) {
                var field = that.fields[i].field;
                query.addAggregation(
                    new es.DateHistogramAggregation({
                        name: field,
                        field : field,
                        interval: "year"
                    })
                );
            }

            // finally set the size and from parameters
            query.size = 0;
            query.from = 0;

            // return the secondary query
            return query;
        }
    }
}

mex.renderers.DualEntryDateRangeSelector = class extends edges.Renderer {
    constructor(params) {
        super(params);

        ///////////////////////////////////////////////////
        // parameters that can be passed in
        this.displayName = edges.util.getParam(params, "displayName", false);

        // this.dateFormat = edges.util.getParam(params, "dateFormat", "MMMM D, YYYY");

        this.ranges = edges.util.getParam(params, "ranges", false);

        ///////////////////////////////////////////////////
        // parameters for tracking internal state

        this.minDate = false;
        this.maxDate = false;
        this.startDate = false;
        this.endDate = false;
        this.years = [];

        ///////////////////

        this.dre = false;

        this.selectId = false;
        this.rangeId = false;

        this.selectJq = false;
        this.rangeJq = false;

        this.drp = false;

        this.namespace = "mex-dualentrydaterangeselector";
    }

    draw() {
        let dre = this.component;

        const containerClass = edges.util.styleClasses(this.namespace, "facet", this);
        const headerClass = edges.util.styleClasses(this.namespace, "header", this);
        const selectClass = edges.util.styleClasses(this.namespace, "select", this);
        const inputClass = edges.util.styleClasses(this.namespace, "input", this);
        const startId = edges.util.htmlID(this.namespace, "start", this);
        const endId = edges.util.htmlID(this.namespace, "end", this);

        function fieldSelector(dre) {
            function fieldOptions() {
                let options = "";
                for (let field of dre.fields) {
                    options += `<option value="${field.field}"'
                                        ${dre.currentField === field.field ? ' selected="selected" ' : ""}>
                                    ${field.display}
                                </option>`;
                }
                return options;
            }

            if (dre.fields.length > 1) {
                return `
                    <div>
                        <select class="${selectClass}" name="${this.selectId}" id="${this.selectId}">
                            ${fieldOptions()}
                        </select>
                    </div>`;
            }
            return "";
        }

        let yearOptions = "";
        for (let year of this.years) {
            yearOptions += `<option value="${year}">${year}</option>`;
        }

        let that = this;
        function headerFrag() {
            let header = "";
            if (that.displayName) {
                header = `<div class="${headerClass}">
                        <div class="ui grid">
                            <div class="sixteen wide column search-facets-container">
                                <h4 class="facet-title">${this.displayName}</h4>
                            </div>
                        </div>
                    </div>`
            }
            return header;
        }

        let frag = `
            <div class="ui ${containerClass}" style="margin-bottom: 1rem;">
                ${fieldSelector(dre)}
                ${headerFrag()}
                <div class="ui grid ${inputClass}">
                    <div class="sixteen wide column">
                        <div class="range-selector-input-row">
                            <label for="${startId}">${i18n.t("From")}</label>
                            <select name="${startId}" id="${startId}">${yearOptions}</select>
                        </div>
                        <div class="range-selector-input-row">
                            <label for="${endId}">${i18n.t("To")}</label>
                            <select name="${endId}" id="${endId}">${yearOptions}</select>
                        </div>
                    </div>
                </div>
            </div>
        `;

        dre.context.html(frag);

        this.prepDates();

        const startSelector = edges.util.idSelector(this.namespace, "start", this);
        const endSelector = edges.util.idSelector(this.namespace, "end", this);
        edges.on(startSelector, "change", this, "rangeChanged");
        edges.on(endSelector, "change", this, "rangeChanged");
    }

    dateRangeDisplay() {
        let startSelector = edges.util.idSelector(this.namespace, "start", this);
        let endSelector = edges.util.idSelector(this.namespace, "end", this);
        let $ss = this.component.jq(startSelector);
        let $es = this.component.jq(endSelector);

        let yearOptions = "";
        for (let year of this.years) {
            yearOptions += `<option value="${year}">${year}</option>`;
        }

        $ss.html(yearOptions);
        $es.html(yearOptions);

        $ss.val(this.startDate.getUTCFullYear());

        // just in case this is a start of the year date
        const oneSecondEarlier = new Date(this.endDate.getTime() - 1000);
        $es.val(oneSecondEarlier.getUTCFullYear());
    }

    _toStartDate(year) {
        let s = `${year}-01-01T00:00:00.000Z`;
        return new Date(s);
    }

    _toEndDate(year) {
        let s = `${year}-12-31T23:59:59.999Z`;
        return new Date(s);
    }

    _bigEndDate(date) {
        return `${date.getUTCFullYear()}-${(date.getUTCMonth() + 1).toString().padStart(2, "0")}-${date.getUTCDate().toString().padStart(2, "0")}`;
    }

    _yearsInRange(startDate, endDate) {
        const startYear = startDate.getUTCFullYear();
        const endYear = endDate.getUTCFullYear();
        const years = [];

        for (let year = startYear; year <= endYear; year++) {
            years.push(year);
        }

        return years;
    }

    rangeChanged(element) {
        let startSelector = edges.util.idSelector(this.namespace, "start", this);
        let endSelector = edges.util.idSelector(this.namespace, "end", this);
        let newStart = this.component.jq(startSelector).val();
        let newEnd = this.component.jq(endSelector).val();

        if (newStart) {
            newStart = this._toStartDate(newStart);
        } else {
            newStart = this.component.defaultEarliest;
        }
        if (newEnd) {
            newEnd = this._toEndDate(newEnd);
        } else {
            newEnd = this.component.defaultLatest;
        }

        this.component.setFrom(newStart);
        this.component.setTo(newEnd);
        this.prepDates();

        let triggered = this.component.triggerSearch();
        if (!triggered) {
            this.prepDates();
        }
    }

    updateDateRange(params) {
        var start = params.start;
        var end = params.end;

        // a date or type has been changed, so set up the parent object

        // ensure that the correct field is set (it may initially be not set)
        var date_type = null;
        if (this.useSelect2) {
            date_type = this.selectJq.select2("val");
        } else {
            date_type = this.selectJq.val();
        }

        if (date_type) {
            this.component.changeField(date_type);
        }

        this.component.setFrom(start.toDate());
        this.component.setTo(end.toDate());
        this.dateRangeDisplay(params);

        // this action should trigger a search (the parent object will
        // decide if that's required)
        var triggered = this.component.triggerSearch();

        // if a search didn't get triggered, we still may need to modify the min/max specified dates
        if (!triggered) {
            this.prepDates();
        }
    }

    typeChanged(element) {
        // ensure that the correct field is set (it may initially be not set)
        var date_type = null;
        if (this.useSelect2) {
            date_type = this.selectJq.select2("val");
        } else {
            date_type = this.selectJq.val();
        }

        this.component.changeField(date_type);

        // unset the range
        this.component.setFrom(false);
        this.component.setTo(false);

        // this action should trigger a search (the parent object will
        // decide if that's required)
        var triggered = this.component.triggerSearch();

        // if a search didn't get triggered, we still may need to modify the min/max specified dates
        if (!triggered) {
            this.prepDates();
        }
    }

    prepDates() {
        let min = this.component.currentEarliest();
        let max = this.component.currentLatest();
        let fr = this.component.fromDate;
        let to = this.component.toDate;

        if (min) {
            this.minDate = min;
            this.startDate = min;
        } else {
            this.minDate = this.component.defaultEarliest;
            this.startDate = this.component.defaultEarliest;
        }

        if (max) {
            this.maxDate = max;
            this.endDate = max;
        } else {
            this.maxDate = this.component.defaultLatest;
            this.endDate = this.component.defaultLatest;
        }

        if (fr) {
            // annoying hack because the component isn't consistent
            if (typeof fr === "string") {
                if (!(fr.includes("-"))) {
                    fr = new Date(parseInt(fr))
                }
            }
            fr = new Date(fr)
            // if from lies before the min date, extend the min range
            if (fr < this.minDate) {
                this.minDate = fr;
            }
            // if from lies after the max date, extend the max range
            if (fr > this.maxDate) {
                this.maxDate = fr;
            }
            this.startDate = fr;
        }
        if (to) {
            // annoying hack because the component isn't consistent
            if (typeof to === "string") {
                if (!(to.includes("-"))) {
                    to = new Date(parseInt(to))
                }
            }
            to = new Date(to)
            // if to lies before the min date, extend the min range
            if (to < this.minDate) {
                this.minDate = to;
            }
            // if to lies after the max date, extend the max range
            if (to > this.maxDate) {
                this.maxDate = to;
            }
            this.endDate = to;
        }

        this.years = this._yearsInRange(this.minDate, this.maxDate);

        this.dateRangeDisplay();
    }
}
