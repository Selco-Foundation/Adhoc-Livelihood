FROM docker.elastic.co/kibana/kibana:8.11.3

# Copy the plugin zip into the container
COPY ./all_tickets_current_status/build/allTicketsCurrentStatus-8.11.3.zip /tmp/all_tickets_current_status-8.11.3.zip
COPY ./vendor_open_ticket_summary/build/vendorOpenTicketSummary-8.11.3.zip /tmp/vendor_open_ticket_summary-8.11.3.zip
COPY ./end_user_asset_mapping/build/endUserAssetMapping-8.11.3.zip /tmp/end_user_asset_mapping-8.11.3.zip

# Install the plugin using the Kibana CLI
RUN kibana-plugin install file:///tmp/all_tickets_current_status-8.11.3.zip
RUN kibana-plugin install file:///tmp/vendor_open_ticket_summary-8.11.3.zip
RUN kibana-plugin install file:///tmp/end_user_asset_mapping-8.11.3.zip
