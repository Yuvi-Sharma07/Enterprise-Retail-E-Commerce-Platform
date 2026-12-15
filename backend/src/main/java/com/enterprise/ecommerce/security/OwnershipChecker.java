package com.enterprise.ecommerce.security;

import com.enterprise.ecommerce.repository.CustomerRepository;
import com.enterprise.ecommerce.repository.NotificationRepository;
import com.enterprise.ecommerce.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * Ownership rules used from {@code @PreAuthorize} expressions, e.g.
 * {@code @PreAuthorize("@ownership.isCustomer(#customerId)")}.
 * Admins may act on any record; everyone else only on their own.
 */
@Component("ownership")
public class OwnershipChecker {

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    /** True when the caller is an admin, or is the customer with this id. */
    public boolean isCustomer(Long customerId) {
        UserDetailsImpl user = currentUser();
        if (user == null || customerId == null) return false;
        if (hasRole("ROLE_ADMIN")) return true;
        return customerRepository.findByUserId(user.getId())
                .map(c -> c.getId().equals(customerId))
                .orElse(false);
    }

    /** True when the caller is an admin, or the order belongs to the calling customer. */
    public boolean ownsOrder(Long orderId) {
        if (currentUser() == null || orderId == null) return false;
        if (hasRole("ROLE_ADMIN")) return true;
        return orderRepository.findById(orderId)
                .map(o -> o.getCustomer() != null && isCustomer(o.getCustomer().getId()))
                .orElse(false);
    }

    /** True when the caller is an admin, or is the user with this id. */
    public boolean isUser(Long userId) {
        UserDetailsImpl user = currentUser();
        if (user == null || userId == null) return false;
        return hasRole("ROLE_ADMIN") || user.getId().equals(userId);
    }

    /** True when the caller is an admin, or the notification was sent to the caller. */
    public boolean ownsNotification(Long notificationId) {
        if (currentUser() == null || notificationId == null) return false;
        if (hasRole("ROLE_ADMIN")) return true;
        return notificationRepository.findById(notificationId)
                .map(n -> n.getUser() != null && isUser(n.getUser().getId()))
                .orElse(false);
    }

    private UserDetailsImpl currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof UserDetailsImpl user) {
            return user;
        }
        return null;
    }

    private boolean hasRole(String role) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream().anyMatch(a -> role.equals(a.getAuthority()));
    }
}
